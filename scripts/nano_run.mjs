// Reads the generated labels with Gemini Nano in Google Chrome, on a Linux Codespace or a desktop.
//   node scripts/nano_run.mjs              only reports whether the model can run here
//   node scripts/nano_run.mjs --download   downloads the model if needed, then reads every image
//   node scripts/nano_run.mjs --open       opens that Chrome on the live app and leaves it open
// Only the device bearing runs. The cloud bearing for the same images is already committed
// (eval/runs/generated-cloud-2026-11-28.json), because App Check refuses automated browsers.
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const download = process.argv.includes("--download");
const port = 9333;
const url = "https://crossbearing-46ce2.web.app/eval.html?bearings=device";
const chromePath =
  process.env.CHROME ??
  [
    "/usr/bin/google-chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((p) => existsSync(p));
if (!chromePath) throw new Error("Google Chrome was not found. Set CHROME to its path.");

const profile = join(root, ".chrome-profile", "nano");
mkdirSync(profile, { recursive: true });
// Chrome unpacks the model through the temporary folder, so keep that inside the project too.
const temp = join(root, ".chrome-profile", "tmp");
mkdirSync(temp, { recursive: true });
const open = process.argv.includes("--open");
const chrome = spawn(
  chromePath,
  [
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--enable-features=OptimizationGuideOnDeviceModel:BypassPerfRequirement/true,PromptAPIForGeminiNano,PromptAPIForGeminiNanoMultimodalInput,AIPromptAPI,AIPromptAPIMultimodalInput",
    // A Linux container has no usable Chrome sandbox and a small /dev/shm. This browser is
    // disposable and opens only this project's own page.
    ...(process.platform === "linux" ? ["--no-sandbox", "--disable-dev-shm-usage"] : []),
    open ? "https://crossbearing-46ce2.web.app/judge" : "about:blank",
  ],
  { detached: open, stdio: "ignore", env: { ...process.env, TMP: temp, TEMP: temp, TMPDIR: temp } },
);

if (open) {
  chrome.unref();
  console.log("Chrome with the on-device model is opening on the live app.");
  process.exit(0);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function connect() {
  for (let i = 0; i < 90; i++) {
    await sleep(1000);
    try {
      const list = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) return page.webSocketDebuggerUrl;
    } catch {
      /* Chrome is still starting */
    }
  }
  throw new Error("Chrome did not start");
}

const socket = new WebSocket(await connect());
await new Promise((r, j) => ((socket.onopen = r), (socket.onerror = j)));
let id = 0;
const waiting = new Map();
socket.addEventListener("message", (e) => {
  const m = JSON.parse(e.data);
  waiting.get(m.id)?.(m);
  waiting.delete(m.id);
});
const send = (method, params = {}) =>
  new Promise((done, fail) => {
    const mine = ++id;
    waiting.set(mine, (m) => (m.error ? fail(new Error(m.error.message)) : done(m.result)));
    socket.send(JSON.stringify({ id: mine, method, params }));
  });
const evaluate = async (expression, userGesture = false) =>
  (await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true, userGesture })).result?.value;

async function finish(code) {
  await send("Browser.close").catch(() => undefined);
  await sleep(1000);
  chrome.kill();
  process.exit(code);
}

await send("Page.enable");
await send("Page.navigate", { url });
for (let i = 0; i < 60 && (await evaluate("document.getElementById('state')?.textContent")) !== "ready"; i++) await sleep(1000);

const availability = () => evaluate("window.deviceState ? window.deviceState() : 'page not ready'");
await evaluate(
  "window.deviceState = async () => typeof LanguageModel === 'undefined' ? 'absent' : LanguageModel.availability({ expectedInputs: [{ type: 'text', languages: ['en'] }, { type: 'image' }], expectedOutputs: [{ type: 'text', languages: ['en'] }] })",
);
let state = await availability();
console.log(`On-device model: ${state}`);
console.log(await evaluate("`${navigator.userAgent} | cores ${navigator.hardwareConcurrency} | memory ${navigator.deviceMemory}`"));

if (state === "absent" || state === "unavailable") await finish(2);
if (!download) {
  console.log("Run again with --download to fetch the model and read the images.");
  await finish(0);
}

if (state !== "available") {
  await evaluate("document.getElementById('prepare').click()", true);
  let last = "";
  for (let minutes = 0; minutes < 45 * 12; minutes++) {
    await sleep(5000);
    const text = await evaluate("document.getElementById('state').textContent");
    if (text !== last) console.log((last = text));
    state = await availability();
    if (state === "available") break;
  }
  if (state !== "available") {
    console.log(`The model did not become available (${state}). Run again to continue the download.`);
    await finish(3);
  }
}

const folder = resolve(root, "eval", "generated");
const files = readdirSync(folder).filter((f) => f.endsWith(".jpeg")).map((f) => join(folder, f));
await send("DOM.enable");
const { root: doc } = await send("DOM.getDocument");
const { nodeId } = await send("DOM.querySelector", { nodeId: doc.nodeId, selector: "#files" });
await send("DOM.setFileInputFiles", { nodeId, files });
await evaluate(
  "window.__run = null; const make = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { if (b.type === 'application/json') b.text().then((t) => (window.__run = t)); return make(b); }; 1",
);
await evaluate("document.getElementById('run').click()", true);
let last = "";
for (;;) {
  await sleep(5000);
  const text = await evaluate("document.getElementById('state').textContent");
  if (text !== last) console.log((last = text));
  if (/^Done|Not ready|Choose/.test(text)) break;
}
await evaluate("document.getElementById('save').click()", true);
await sleep(2000);
const run = await evaluate("window.__run");
if (!run) {
  console.log("No run was captured.");
  await finish(4);
}
const out = join(root, "eval", "runs", `generated-device-${new Date().toISOString().slice(0, 10)}.json`);
writeFileSync(out, JSON.stringify(JSON.parse(run), null, 2) + "\n");
console.log(`Saved ${out}`);
await finish(0);
