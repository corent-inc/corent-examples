// Loaded before a JavaScript example: sends its requests to the stand-in and
// makes waiting short. Any other address is refused, so a test can never reach
// the real service.
import dns from "node:dns";

// Whatever client an example uses, it cannot leave this computer.
dns.lookup = (name) => { throw new Error(`A test tried to reach ${name}`); };

const real = globalThis.fetch;
const mock = new URL(process.env.MOCK_URL);
globalThis.fetch = (input, init) => {
  const request = new Request(input, init);
  const url = new URL(request.url);
  if (!["api.corent.tech", "files.corent.test"].includes(url.host)) throw new Error(`A test tried to reach ${url.host}`);
  const headers = new Headers(request.headers);
  headers.set("x-real-host", url.host);
  url.protocol = mock.protocol;
  url.host = mock.host;
  return real(new Request(url, new Request(request, { headers })));
};
const later = globalThis.setTimeout;
globalThis.setTimeout = (run, ms, ...rest) => later(run, ms > 60_000 ? ms : Math.min(ms ?? 0, 5), ...rest);
