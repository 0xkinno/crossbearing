/** Reads each photo under four configurations and saves the raw outputs. Scored by eval/score.ts. */
import "@fontsource/instrument-serif/400.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import { getGenerativeModel, InferenceMode } from "firebase/ai";
import { PLAIN_PROMPT, PROMPT_VERSION, readLabelPrompt } from "@crossbearing/core";
import { cloudModel, deviceModel, deviceState, prepareDevice, takeCloudBearing, takeDeviceBearing, LANGUAGES, type BearingResult } from "./ai/bearings.ts";
import { toJpeg } from "./ai/jpeg.ts";
import { setting, start } from "./lib/firebase.ts";

const CONFIGURATIONS = ["nano-plain", "nano-crossbearing", "cloud-plain", "cloud-crossbearing"] as const;
type Configuration = (typeof CONFIGURATIONS)[number];

async function read(configuration: Configuration, jpegBase64: string): Promise<BearingResult> {
  const s = start();
  const name = setting("cloud_model");
  const plain = configuration.endsWith("plain");
  const prompt = plain ? PLAIN_PROMPT : readLabelPrompt();
  if (configuration.startsWith("nano")) {
    return takeDeviceBearing(
      () =>
        plain
          ? getGenerativeModel(s.ai, { mode: InferenceMode.ONLY_ON_DEVICE, inCloudParams: { model: name }, onDeviceParams: { createOptions: LANGUAGES as never } })
          : deviceModel(s.ai, name),
      jpegBase64,
      prompt,
    );
  }
  return takeCloudBearing(
    () => (plain ? getGenerativeModel(s.ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: { model: name } }) : cloudModel(s.ai, name)),
    jpegBase64,
    60_000,
    prompt,
  );
}

const el = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const state = el("state");
const rows: unknown[] = [];
const say = (t: string) => (state.textContent = t);

el("prepare").addEventListener("click", async () => {
  try {
    await prepareDevice(start().ai, setting("cloud_model"), (p) => say(`downloading ${Math.round(p * 100)}%`));
    say(`on-device model: ${await deviceState()}`);
  } catch (e) {
    say((e as Error).message);
  }
});

el("run").addEventListener("click", async () => {
  const files = [...(el<HTMLInputElement>("files").files ?? [])].sort((a, b) => a.name.localeCompare(b.name));
  // ?bearings=cloud measures the cloud reading alone, for a machine with no on-device model.
  const only = new URLSearchParams(location.search).get("bearings");
  const cloudOnly = only === "cloud";
  const deviceOnly = only === "device";
  const nano = (await deviceState()) === "available";
  if (!files.length) return say("Choose the photographs first.");
  if ((!nano && !cloudOnly) || !start().cloud) return say(`Not ready. On-device model available: ${nano}. Firebase project in this build: ${start().cloud}.`);
  const wanted = cloudOnly ? "cloud" : deviceOnly ? "nano" : "";
  const chosen = CONFIGURATIONS.filter((c) => c.startsWith(wanted));
  rows.length = 0;
  for (const [i, file] of files.entries()) {
    const jpeg = await toJpeg(file);
    const id = file.name.replace(/\.[a-z]+$/i, "");
    for (const configuration of chosen) {
      say(`photo ${i + 1} of ${files.length}: ${id}, ${configuration}`);
      const t0 = performance.now();
      try {
        const r = await read(configuration, jpeg.base64);
        rows.push({ id, configuration, reading: r.reading, raw: r.raw, source: r.source, ms: r.ms, bytesSent: r.bytesSent, tokens: r.tokens, photoSha256: jpeg.sha256 });
      } catch (e) {
        rows.push({ id, configuration, reading: null, error: (e as Error).message, ms: Math.round(performance.now() - t0), bytesSent: 0, tokens: null, photoSha256: jpeg.sha256 });
      }
      // The free tier limits requests per minute.
      if (configuration.startsWith("cloud")) await new Promise((r) => setTimeout(r, 4500));
    }
  }
  say(`Done: ${rows.length} readings. Download the run.`);
  el<HTMLButtonElement>("save").disabled = false;
});

el("save").addEventListener("click", () => {
  const record = { ranAt: new Date().toISOString(), userAgent: navigator.userAgent, cloudModel: setting("cloud_model"), promptVersion: PROMPT_VERSION, rows };
  const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `run-${record.ranAt.slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
});
say("ready");
