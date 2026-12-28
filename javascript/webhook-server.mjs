// Receive finished jobs from Corent and check that they are real.
//
//   CORENT_WEBHOOK_SECRET="a long random secret" node webhook-server.mjs
//
// Needs nothing but Node. Put it behind an https address, then start a job
// that calls it with webhook-send.mjs.
import { createHmac, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";

const secret = process.env.CORENT_WEBHOOK_SECRET;
if (!secret) throw new Error("Set CORENT_WEBHOOK_SECRET first.");
const MAX_BYTES = 1_000_000;
const seen = new Set(); // use your database in a real app

function isFromCorent(body, header) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split(/=(.*)/s).slice(0, 2)));
  const age = Math.abs(Date.now() / 1000 - Number(parts.t));
  if (!parts.t || !parts.v1 || !(age <= 300)) return false; // missing, or old enough to be a replay
  const expected = createHmac("sha256", secret).update(`${parts.t}.`).update(body).digest();
  const received = Buffer.from(parts.v1, "hex");
  return received.length === expected.length && timingSafeEqual(received, expected);
}

const server = createServer(async (request, response) => {
  const reply = (status) => response.writeHead(status).end();
  if (request.method !== "POST") return reply(405);
  const chunks = [];
  let size = 0;
  try {
    for await (const chunk of request) {
      size += chunk.length;
      if (size > MAX_BYTES) return reply(413);
      chunks.push(chunk);
    }
  } catch {
    return; // the sender hung up
  }
  const body = Buffer.concat(chunks); // check the bytes as they arrived, then parse
  if (!isFromCorent(body, String(request.headers["x-corent-signature"] ?? ""))) return reply(401);
  reply(204); // answer first, do slow work after

  const job = JSON.parse(body);
  const name = job.id ?? job.film_id;
  if (seen.has(name)) return; // the same result can arrive twice
  seen.add(name);
  if (job.status === "completed") {
    const files = job.videos ?? job.images ?? job.audio ?? [{ url: job.video_url }]; // a film has one address
    console.log("Done:", name, ...files.map((f) => f.url));
  } else {
    console.log("Not made:", name, job.status, job.error_message ?? "");
  }
});

const port = Number(process.env.PORT ?? 8787);
server.listen(port, () => console.log(`Listening on port ${port}`));
