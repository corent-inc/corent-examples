// A stand-in for the Corent API. It makes nothing and costs nothing, but it is
// strict: a request that does not fit openapi.json, or a paid request without a
// price limit, is written down as a problem and fails the test.
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import Ajv from "ajv/dist/2020.js";
import addFormats from "ajv-formats";

const api = JSON.parse(readFileSync(new URL("./openapi.json", import.meta.url), "utf8"));
const FILES = "https://files.corent.test";
const PAID = new Set(["createImage", "createVideo", "createSpeech", "createChatCompletion", "createFilm", "upscaleImage",
  "removeBackground", "editImage", "createInvocation", "createRun", "createImageBatch", "createVideoBatch"]);

const ajv = new Ajv({ strict: false, allErrors: true });
addFormats(ajv);
ajv.addSchema({ $id: "api", components: api.components });
const checks = new Map();
function wrong(schema, value) {
  const key = JSON.stringify(schema);
  if (!checks.has(key)) checks.set(key, ajv.compile(JSON.parse(key.replaceAll('"#/components', '"api#/components'))));
  const check = checks.get(key);
  if (!check(value)) return ajv.errorsText(check.errors);
  const named = schema.$ref ? api.components.schemas[schema.$ref.split("/").pop()] : schema;
  if (named?.properties && !named.additionalProperties)
    for (const field of Object.keys(value)) if (!(field in named.properties)) return `${field} is not a field of this request`;
  return "";
}
function operation(method, path) {
  for (const [pattern, item] of Object.entries(api.paths)) {
    const match = item[method] && new RegExp(`^${pattern.replace(/\{[^}]+\}/g, "([^/]+)")}$`).exec(path);
    if (match) return { op: item[method], id: match[1] };
  }
  return {};
}

const file = (name) => `${FILES}/${name}`;
const image = (body) => ({
  id: randomUUID(), status: "completed",
  images: Array.from({ length: body.n ?? 1 }, () => ({ url: file("picture.png"), width: 1024, height: 1024 })),
  meta: { model: body.model ?? "image-routed", cost_cents: 8, duration_ms: 9000, quality: "default", quality_source: "default", hint: "Made with Corent's default." },
});
const FILM = { characters: [], scenes: [{ index: 0, duration_s: 10, setting: "a bakery", action: "The baker opens a bag of flour.", camera: "close up", characters: [], dialogue: [] }] };

export async function startMock() {
  const problems = [];
  const calls = [];
  const jobs = new Map(); // id -> { polls, done }
  const answer = (op, body, id) => {
    switch (op.operationId) {
      case "createImage": case "upscaleImage": case "removeBackground": case "editImage": return [200, image(body)];
      case "createVideo": {
        const job = randomUUID();
        jobs.set(job, { polls: 0, done: { id: job, status: "completed",
          videos: [{ url: file("clip.mp4"), width: 1280, height: 720, duration_s: body.duration_s ?? 5, resolution: "720p",
            ...(body.return_last_frame ? { last_frame_url: file("last.png") } : {}) }],
          meta: { model: body.model ?? "video-routed", cost_cents: 65, duration_ms: 100000 } } });
        return [202, { id: job, status: "processing", meta: { model: body.model ?? "video-routed" } }];
      }
      case "createImageBatch": case "createVideoBatch": return [202, { batch_id: randomUUID(), job_ids: body.items.map(() => randomUUID()) }];
      case "getBatch": return [200, { batch_id: id, total: 1, completed: 1, failed: 0, pending: 0, jobs: [] }];
      case "getJob": {
        const job = jobs.get(id) ?? { polls: 1, done: { ...image({}), id } };
        return [200, job.polls++ ? job.done : { id, status: "processing" }];
      }
      case "createSpeech": return [200, { id: randomUUID(), status: "completed", audio_url: file("speech.mp3"), meta: { model: "audio-routed", cost_cents: 5, duration_ms: 1200 } }];
      case "listVoices": return [200, { voices: [{ voice_id: "narrator", name: "Narrator" }] }];
      case "createChatCompletion": return [200, { id: "chat-1", object: "chat.completion", created: 1, model: body.model,
        choices: [{ index: 0, message: { role: "assistant", content: "Bookmark, hook, zipper pull." }, finish_reason: "stop" }],
        usage: { prompt_tokens: 12, completion_tokens: 9, total_tokens: 21 }, corent: { cost_cents: 3 } }];
      case "planFilm": return [200, { plan_id: "plan_1", title: "Flour and Gold", logline: "A baker finds a map.", style: "warm",
        ...FILM, total_duration_s: 20, estimated_cost_cents: 700, estimated_cost_range: { min: 600, max: 700 }, expires_at: "2030-01-01T00:00:00Z" }];
      case "createFilm": return [202, { film_id: "film_1", status: "queued", estimated_cost_cents: 700 }];
      case "getFilm": {
        const film = jobs.get(id) ?? { polls: 0 };
        jobs.set(id, film);
        const none = { stage_detail: null, title: null, video_url: null, duration_s: null, cost_cents: null, error: null, error_message: null,
          created_at: null, completed_at: null, customer_id: null, characters: [], scenes: [], quality_notes: [] };
        return [200, film.polls++
          ? { ...none, film_id: id, status: "completed", progress_percent: 100, title: "Flour and Gold", video_url: file("film.mp4"), duration_s: 20, cost_cents: 640, billed: true }
          : { ...none, film_id: id, status: "shooting", progress_percent: 40, billed: false }];
      }
      case "createUpload": return [200, { id: randomUUID(), url: file("upload.png"), kind: "image", content_type: "image/png", bytes: 3, expires_at: "2030-01-01T00:00:00Z" }];
      case "getBalance": return [200, { balance_cents: 1000, held_cents: 0, available_cents: 1000 }];
      case "listModels": return [200, { count: 3, models: [
        { model: "corent-seedream-5.0", kind: "image", maker: "Example Lab", status: "live", price_cents: 8, price_unit: "per image" },
        { model: "corent-seedance-2.5", kind: "video", maker: "Example Lab", status: "live", price_cents: 65, price_unit: "per 5 second clip" },
        { model: "corent-claude-sonnet-5", kind: "text", maker: "Example Lab", status: "live", price_cents: 3, price_unit: "minimum per reply" }] }];
      case "createInvocation": case "getInvocation": case "stopInvocation": case "reconcileInvocation": return [200, { id: id ?? randomUUID(), state: "completed", done: true, output: { text: "Hello there." } }];
      case "createApiKey": return [200, { id: randomUUID(), name: body.name ?? "", key_prefix: "co_live_mock", api_key: "co_live_mock", scopes: [] }];
      case "writeMemory": return [200, { name: id, version: body.expected_version + 1, value: body.value }];
      case "readMemory": return [200, { name: id, version: 1, value: {} }];
      case "getUsage": return [200, { jobs: [], total_cents: 0 }];
      default: return [200, {}];
    }
  };

  const server = createServer(async (request, response) => {
    const chunks = [];
    for await (const chunk of request) chunks.push(chunk);
    const raw = Buffer.concat(chunks);
    if (request.headers["x-real-host"] === new URL(FILES).host) return response.end("file");
    const url = new URL(request.url, "http://mock");
    const where = `${request.method} ${url.pathname}`;
    const send = (status, value) => response.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(value));
    const refuse = (status, message) => send(status, { error: { code: "invalid_request", message, type: "invalid_request_error" }, detail: message });
    const problem = (what) => { problems.push(`${where}: ${what}`); refuse(422, what); };

    const { op, id } = operation(request.method.toLowerCase(), url.pathname);
    if (!op) return problem("this endpoint does not exist");
    calls.push(op.operationId);
    if (!op.security && !/^Bearer co_live_/.test(request.headers.authorization ?? "")) return problem("no key");
    let body = {};
    const json = op.requestBody?.content["application/json"];
    if (json && /json/.test(request.headers["content-type"] ?? "")) {
      body = JSON.parse(raw);
      const error = wrong(json.schema, body);
      if (error) return problem(error);
      if (PAID.has(op.operationId)) {
        const paid = body.items ?? [body];
        if (paid.some((p) => !Number.isInteger(p.max_cost_cents))) return problem("a paid request without a price limit");
        if (paid.some((p) => p.max_cost_cents < 3)) return refuse(400, "Nothing can do this for 1 cent.");
      }
    }
    const [status, value] = answer(op, body, id);
    const schema = op.responses[status]?.content?.["application/json"]?.schema;
    const lie = schema && wrong(schema, value);
    if (lie) problems.push(`${where}: the stand-in answered with something the API would not: ${lie}`);
    if (body.stream) {
      const chunk = (extra) => `data: ${JSON.stringify({ id: "chat-1", object: "chat.completion.chunk", created: 1, model: body.model, ...extra })}\n\n`;
      response.writeHead(200, { "content-type": "text/event-stream" });
      for (const word of ["Bookmark, ", "hook."]) response.write(chunk({ choices: [{ index: 0, delta: { content: word }, finish_reason: null }] }));
      return response.end(`${chunk({ choices: [{ index: 0, delta: {}, finish_reason: "stop" }], usage: value.usage, corent: value.corent })}data: [DONE]\n\n`);
    }
    send(status, value);
  });
  await new Promise((ready) => server.listen(0, "127.0.0.1", ready));
  return { url: `http://127.0.0.1:${server.address().port}`, problems, calls, close: () => server.close() };
}
