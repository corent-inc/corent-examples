"""Receive finished jobs from Corent and check that they are real.

    CORENT_WEBHOOK_SECRET="a long random secret" python webhook_server.py

Needs nothing but Python. Put it behind an https address, then start a job
that calls it with webhook_send.py.
"""
import hashlib
import hmac
import json
import os
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

SECRET = os.environ["CORENT_WEBHOOK_SECRET"]
MAX_BYTES = 1_000_000
seen = set()  # use your database in a real app


def is_from_corent(body: bytes, header: str) -> bool:
    parts = dict(p.split("=", 1) for p in header.split(",") if "=" in p)
    stamp, received = parts.get("t", ""), parts.get("v1", "")
    if not stamp.isdecimal() or abs(time.time() - int(stamp)) > 300:
        return False  # missing, or old enough to be a replay
    expected = hmac.new(SECRET.encode(), stamp.encode() + b"." + body, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected.encode(), received.encode())


class Webhook(BaseHTTPRequestHandler):
    def do_POST(self):
        length = int(self.headers.get("Content-Length") or 0)
        if not 0 < length <= MAX_BYTES:
            return self.reply(413)
        body = self.rfile.read(length)  # check the bytes as they arrived, then parse
        if not is_from_corent(body, self.headers.get("X-Corent-Signature", "")):
            return self.reply(401)
        self.reply(204)  # answer first, do slow work after

        job = json.loads(body)
        name = job.get("id") or job.get("film_id")
        if name in seen:  # the same result can arrive twice
            return
        seen.add(name)
        if job["status"] == "completed":
            files = job.get("videos") or job.get("images") or job.get("audio") or []
            urls = [f["url"] for f in files] or [job.get("video_url")]  # a film has one address
            print("Done:", name, *urls, flush=True)
        else:
            print("Not made:", name, job["status"], job.get("error_message") or "", flush=True)

    def reply(self, status: int):
        self.send_response(status)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def log_message(self, *args):
        pass


port = int(os.environ.get("PORT", 8787))
print(f"Listening on port {port}", flush=True)
ThreadingHTTPServer(("", port), Webhook).serve_forever()
