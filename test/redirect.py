"""Runs one Python example against the stand-in. See redirect.mjs."""
import importlib
import os
import runpy
import socket
import sys
import time
import urllib.request
from urllib.parse import urlsplit

MOCK = urlsplit(os.environ["MOCK_URL"])

# Whatever client an example uses, it cannot leave this computer.
look_up = socket.getaddrinfo


def local_only(host, *args, **kwargs):
    name = host.decode() if isinstance(host, bytes) else host
    if name not in ("127.0.0.1", "", None):
        raise RuntimeError(f"A test tried to reach {name}")
    return look_up(host, *args, **kwargs)


socket.getaddrinfo = local_only


def check(host):
    if host not in ("api.corent.tech", "files.corent.test"):
        raise RuntimeError(f"A test tried to reach {host}")


# The Corent kit uses httpx and the OpenAI client uses httpx2.
for name in ("httpx", "httpx2"):
    try:
        library = importlib.import_module(name)
    except ImportError:
        continue

    def handle_request(self, request, send=library.HTTPTransport.handle_request):
        check(request.url.host)
        request.headers["x-real-host"] = request.url.host
        request.url = request.url.copy_with(scheme=MOCK.scheme, host=MOCK.hostname, port=MOCK.port)
        return send(self, request)

    library.HTTPTransport.handle_request = handle_request

open_real = urllib.request.OpenerDirector.open


def open_url(self, url, *args, **kwargs):
    parts = urlsplit(url)
    check(parts.hostname)
    request = urllib.request.Request(
        parts._replace(scheme=MOCK.scheme, netloc=MOCK.netloc).geturl(), headers={"x-real-host": parts.hostname}
    )
    return open_real(self, request, *args, **kwargs)


urllib.request.OpenerDirector.open = open_url
time.sleep = lambda seconds: None
sys.argv = sys.argv[1:]
sys.path[0] = os.path.dirname(sys.argv[0])
runpy.run_path(sys.argv[0], run_name="__main__")
