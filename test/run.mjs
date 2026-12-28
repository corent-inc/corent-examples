// Runs every example, in both languages, against a stand-in for the API.
// Needs no key and spends nothing. Set PYTHON to choose the Python to use.
import { spawn } from "node:child_process";
import { createHmac } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { startMock } from "./mock.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const python = process.env.PYTHON ?? "python3";
const secret = "a long random secret";
const EXAMPLES = { // name -> what to type, the files it saves, and the paid calls it makes
  image: { files: ["lighthouse.png"], paid: ["createImage"] },
  video: { files: ["forest.mp4"], paid: ["createVideo"] },
  "sentence-to-clip": { args: ["a red kite"], type: "y\n", files: ["clip.mp4"], paid: ["createImage", "createVideo"] },
  "same-character": { files: ["scene-1.mp4", "scene-2.mp4"], paid: ["createImage", "createVideo", "createVideo"] },
  "chat-openai": { files: [], paid: ["createChatCompletion"], says: "It cost 3 cents" },
  "price-limit": { files: [], paid: ["createVideo"], says: "Refused, nothing charged" },
  "webhook-send": { args: ["https://example.com/corent"], files: [], paid: ["createVideo"], says: "Started" },
  film: { type: "y\n", files: ["film.mp4"], paid: ["createFilm"] },
};
const failures = [];
const fail = (name, why) => failures.push(`${name}: ${why}`);

function start(language, name, { args = [], env = {}, cwd }) {
  const script = language === "python" ? join(root, "python", `${name.replaceAll("-", "_")}.py`) : join(root, "javascript", `${name}.mjs`);
  const command = language === "python"
    ? [python, [join(root, "test/redirect.py"), script, ...args]]
    : [process.execPath, ["--import", new URL("./redirect.mjs", import.meta.url).href, script, ...args]];
  const child = spawn(...command, { cwd, env: { ...process.env, CORENT_API_KEY: "co_live_test", CORENT_WEBHOOK_SECRET: secret, PYTHONDONTWRITEBYTECODE: "1", ...env } });
  child.text = "";
  for (const stream of [child.stdout, child.stderr]) stream.on("data", (d) => { child.text += d; });
  child.on("error", (e) => { child.text += e.message; });
  child.ended = new Promise((done) => child.on("close", done));
  return child;
}
const temp = () => mkdtempSync(join(tmpdir(), "corent-example-"));

async function runOne(language, name, plan) {
  const label = `${language} ${name}`;
  const mock = await startMock();
  const cwd = temp();
  const child = start(language, name, { ...plan, cwd, env: { MOCK_URL: mock.url } });
  child.stdin.end(plan.type ?? "");
  const timer = setTimeout(() => child.kill(), 30_000);
  const code = await child.ended;
  clearTimeout(timer);
  mock.close();
  if (code !== 0) fail(label, `ended with ${code}\n${child.text}`);
  for (const p of mock.problems) fail(label, p);
  const saved = readdirSync(cwd).sort().join(", ");
  if (saved !== [...plan.files].sort().join(", ")) fail(label, `saved "${saved}" and not "${plan.files.join(", ")}"`);
  for (const f of readdirSync(cwd)) if (readFileSync(join(cwd, f), "utf8") !== "file") fail(label, `${f} is not the finished file`);
  const free = new Set(["getJob", "getFilm", "listModels", "getBalance", "planFilm"]);
  const paid = mock.calls.filter((c) => !free.has(c)).join(", ");
  if (paid !== plan.paid.join(", ")) fail(label, `made these paid calls: ${paid}`);
  if (plan.says && !child.text.includes(plan.says)) fail(label, `did not say "${plan.says}":\n${child.text}`);
  if (/undefined|None\b|NaN/.test(child.text)) fail(label, `printed an empty value:\n${child.text}`);
  rmSync(cwd, { recursive: true });
}

/** Saying no must stop before the expensive part. */
async function runNo(language, name, paid) {
  const mock = await startMock();
  const cwd = temp();
  const child = start(language, name, { cwd, env: { MOCK_URL: mock.url } });
  child.stdin.end("n\n");
  await child.ended;
  mock.close();
  const made = mock.calls.filter((c) => c.startsWith("create")).join(", ");
  if (made !== paid) fail(`${language} ${name}, answered no`, `made these paid calls: ${made}`);
  rmSync(cwd, { recursive: true });
}

async function runWebhook(language, port) {
  const label = `${language} webhook-server`;
  const child = start(language, "webhook-server", { cwd: tmpdir(), env: { PORT: String(port), MOCK_URL: "http://127.0.0.1:9" } });
  for (let i = 0; i < 100 && !child.text.includes("Listening"); i++) await new Promise((r) => setTimeout(r, 100));
  const send = async (value, { age = 0, key = secret, header } = {}) => {
    const body = typeof value === "string" ? value : JSON.stringify(value);
    const t = Math.floor(Date.now() / 1000) - age;
    const v1 = createHmac("sha256", key).update(`${t}.${body}`).digest("hex");
    const response = await fetch(`http://127.0.0.1:${port}/`, { method: "POST", body, headers: { "x-corent-signature": header ?? `t=${t},v1=${v1}` } });
    return response.status;
  };
  const expect = async (what, status, ...rest) => {
    const got = await send(...rest).catch((e) => e.message);
    if (got !== status) fail(label, `${what} answered ${got} and not ${status}\n${child.text}`);
  };
  const done = { id: "job-1", status: "completed", videos: [{ url: "https://files.corent.test/clip.mp4" }] };
  await expect("a real delivery", 204, done);
  await expect("the same delivery again", 204, done);
  await expect("a film", 204, { type: "film", film_id: "film-1", status: "completed", video_url: "https://files.corent.test/film.mp4" });
  await expect("a failed job", 204, { id: "job-2", status: "failed", error: "generation_failed" });
  await expect("a wrong secret", 401, done, { key: "guess" });
  await expect("an old delivery", 401, done, { age: 900 });
  await expect("no signature", 401, done, { header: "" });
  await expect("a broken signature", 401, done, { header: "t=\u00b2,v1=\u00b2" });
  // The server may hang up before the whole body is sent. Both mean no.
  const huge = await send("x".repeat(1_000_001)).catch(() => 413);
  if (huge !== 413) fail(label, `a huge body answered ${huge} and not 413`);
  await expect("a real delivery after that", 204, done);
  child.kill();
  await child.ended;
  const lines = child.text.trim().split("\n");
  if (lines.length !== 4 || !/^Done: job-1 https/.test(lines[1]) || !/^Done: film-1 https/.test(lines[2]) || !/^Not made: job-2 failed/.test(lines[3])) fail(label, `printed:\n${child.text}`);
}

for (const language of ["javascript", "python"]) {
  const names = readdirSync(join(root, language)).filter((f) => /\.(mjs|py)$/.test(f)).map((f) => f.replace(/\.\w+$/, "").replaceAll("_", "-")).sort();
  const known = [...Object.keys(EXAMPLES), "webhook-server"].sort();
  if (names.join() !== known.join()) fail(language, `has ${names.join(", ")} but the test knows ${known.join(", ")}`);
  await Promise.all([
    ...Object.entries(EXAMPLES).map(([name, plan]) => runOne(language, name, plan)),
    runNo(language, "sentence-to-clip", "createImage"),
    runNo(language, "film", ""),
    runWebhook(language, language === "python" ? 18788 : 18787),
  ]);
}
if (failures.length) { console.error(failures.map((f) => (f.length > 1500 ? `${f.slice(0, 200)}\n...\n${f.slice(-1200)}` : f)).join("\n\n")); process.exit(1); }
console.log(`${Object.keys(EXAMPLES).length + 1} examples work in both languages.`);
