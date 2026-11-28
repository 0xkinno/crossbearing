/** Everything that calls a model. Each call is written to the ledger before it is made. */
import { houseStyle, plainSentence, PROMPT_VERSION, readLabelPrompt, REPORT_SYSTEM, RULES, ITEM_CLASSES, sentenceKeepsFacts, type DateRole, type ItemClass, type ReportRow } from "@crossbearing/core";
import { getGenerativeModel, InferenceMode, InferenceSource } from "firebase/ai";
import {
  cloudModel,
  deviceModel,
  deviceState,
  DeviceUnavailable,
  isTimeout,
  takeCloudBearing,
  takeDeviceBearing,
  base64Bytes,
  type BearingResult,
} from "../ai/bearings.ts";
import { toBase64, toJpeg, type Crop, type Jpeg } from "../ai/jpeg.ts";
import { setting, start } from "./firebase.ts";
import { addReading, getState, loadPhoto, putItem, putLedger, savePhoto, setQueue, updateSettings } from "./store.ts";
import { awaitingCloud, formatBytes, officerReading, type Item, type LedgerEntry, type StoredReading } from "./model.ts";

let sequence = 0;
const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(sequence++).toString(36)}-${crypto.randomUUID().slice(0, 6)}`;

function open(task: LedgerEntry["task"], mode: LedgerEntry["mode"], itemId: string | null, bytes: number) {
  const entry: LedgerEntry = {
    id: newId("l"),
    itemId,
    task,
    mode,
    source: "pending",
    bytesSent: bytes,
    ms: 0,
    ok: null,
    note: "Call started",
    createdAt: Date.now(),
  };
  putLedger(entry);
  return (patch: Partial<LedgerEntry>) => putLedger({ ...entry, ...patch });
}

function toReading(item: Item, sha: string, bearing: "device" | "cloud", model: string, r: BearingResult): StoredReading {
  return {
    id: newId(bearing === "device" ? "d" : "c"),
    itemId: item.id,
    photoSha: sha,
    generation: item.generation,
    bearing,
    source: r.source,
    printedText: r.reading.printedText,
    role: r.reading.role,
    abstained: !r.reading.readable,
    ms: r.ms,
    bytesSent: r.bytesSent,
    model,
    promptVersion: PROMPT_VERSION,
    client: "web",
    createdAt: Date.now(),
  };
}

export type Outcome = { ok: true; result: BearingResult } | { ok: false; message: string; timedOut?: boolean };

export async function runDevice(item: Item, jpeg: Jpeg): Promise<Outcome> {
  const state = await deviceState();
  if (state !== "available") {
    const message = new DeviceUnavailable(state).message;
    putLedger({ id: newId("l"), itemId: item.id, task: "device bearing", mode: "ONLY_ON_DEVICE", source: "none", bytesSent: 0, ms: 0, ok: false, note: message, createdAt: Date.now() });
    return { ok: false, message };
  }
  const { ai } = start();
  const settle = open("device bearing", "ONLY_ON_DEVICE", item.id, 0);
  const t0 = performance.now();
  try {
    const result = await takeDeviceBearing(() => deviceModel(ai, setting("cloud_model")), jpeg.base64, readLabelPrompt(RULES[item.itemClass].name));
    settle({ source: result.source, ms: result.ms, ok: true, note: result.reading.readable ? "Read" : "Abstained" });
    addReading(toReading(item, jpeg.sha256, "device", "gemini-nano", result));
    return { ok: true, result };
  } catch (e) {
    const message = (e as Error).message;
    settle({ source: "none", ms: Math.round(performance.now() - t0), ok: false, note: message });
    return { ok: false, message };
  }
}

export async function runCloud(item: Item, jpeg: Pick<Jpeg, "base64" | "sha256">): Promise<Outcome> {
  const s = start();
  if (!s.cloud) return { ok: false, message: "This build has no Firebase project, so there is no cloud bearing" };
  const name = setting("cloud_model");
  const timeout = setting("cloud_timeout_ms");
  const settle = open("cloud bearing", "ONLY_IN_CLOUD", item.id, base64Bytes(jpeg.base64));
  const t0 = performance.now();
  try {
    const result = await takeCloudBearing(() => cloudModel(s.ai, name), jpeg.base64, timeout, readLabelPrompt(RULES[item.itemClass].name));
    const tokens = result.tokens ? `, ${result.tokens.input} tokens in, ${result.tokens.output} out` : "";
    settle({ source: result.source, ms: result.ms, ok: true, note: `${result.reading.readable ? "Read" : "Abstained"}${tokens}` });
    addReading(toReading(item, jpeg.sha256, "cloud", name, result));
    return { ok: true, result };
  } catch (e) {
    const timedOut = isTimeout(e);
    const message = timedOut ? `Timed out after ${timeout} ms, will retry` : (e as Error).message;
    settle({ source: "none", ms: Math.round(performance.now() - t0), ok: false, note: message });
    return { ok: false, message, timedOut };
  }
}

/** A new photograph of an item. The first bearing runs at once; the second waits for the queue. */
export async function photograph(item: Item, source: Blob, crop: Crop): Promise<{ jpeg: Jpeg; device: Outcome }> {
  const jpeg = await toJpeg(source, crop);
  await savePhoto(jpeg.sha256, jpeg.blob);
  const updated = { ...item, photoSha: jpeg.sha256 };
  putItem(updated);
  const device = await runDevice(updated, jpeg);
  void runQueue(false);
  return { jpeg, device };
}

export function confirmByEye(item: Item, printedText: string, role: DateRole): void {
  const officer = getState().settings.officer.trim() || "Officer";
  addReading(officerReading(item, printedText, role, officer, Date.now()));
}

export function replaceFromSpares(item: Item, removedDate: string): void {
  putItem({ ...item, photoSha: null, generation: item.generation + 1, replacedDate: removedDate });
}

export function addItem(fields: Pick<Item, "tag" | "itemClass" | "deck" | "location">): Item {
  const item: Item = { ...fields, id: newId("i"), photoSha: null, generation: 0, createdAt: Date.now() };
  putItem(item);
  return item;
}

export const setHold = (hold: boolean): void => {
  updateSettings({ hold });
  if (!hold) void runQueue(false);
};

/** A tiny request to the app's own origin. A slow answer holds the queue; it never hangs it. */
export async function checkLink(maxMs: number): Promise<{ ok: boolean; ms: number }> {
  const t0 = performance.now();
  try {
    await fetch(`/mark.svg?link=${Date.now()}`, { method: "HEAD", cache: "no-store", signal: AbortSignal.timeout(maxMs) });
    return { ok: true, ms: Math.round(performance.now() - t0) };
  } catch {
    return { ok: false, ms: Math.round(performance.now() - t0) };
  }
}

export async function waitingSize(): Promise<{ count: number; bytes: number }> {
  let bytes = 0;
  let count = 0;
  for (const item of awaitingCloud(getState().voyage)) {
    const blob = await loadPhoto(item.photoSha!);
    if (!blob) continue;
    count++;
    bytes += blob.size;
  }
  return { count, bytes };
}

let inFlight = false;

export async function runQueue(byHand: boolean): Promise<void> {
  if (inFlight || getState().source !== "own") return;
  // Claimed before the first await: two triggers arriving together must not send a photo twice.
  inFlight = true;
  try {
    await drainQueue(byHand);
  } finally {
    inFlight = false;
  }
}

async function drainQueue(byHand: boolean): Promise<void> {
  const { count, bytes } = await waitingSize();
  const label = `${count} ${count === 1 ? "label" : "labels"} waiting, ${formatBytes(bytes)}`;
  const say = (message: string, running = false) => setQueue({ message, running });
  if (count === 0) return say("");
  if (!start().cloud) return say(`${label}. This build has no cloud project.`);
  if (!setting("second_bearing_enabled")) return say(`${label}. The second bearing is switched off in Remote Config.`);
  if (getState().settings.hold && !byHand) return say(`${label}. Held until you release the queue.`);
  if (!navigator.onLine) return say(`${label}. No signal.`);
  const link = await checkLink(setting("link_probe_max_ms"));
  if (!link.ok) return say(`Link slow or down: ${label}.`);
  let done = 0;
  for (const item of awaitingCloud(getState().voyage)) {
    const blob = await loadPhoto(item.photoSha!);
    if (!blob) continue;
    say(`Taking second bearing ${done + 1} of ${count}`, true);
    const base64 = toBase64(new Uint8Array(await blob.arrayBuffer()));
    const outcome = await runCloud(item, { base64, sha256: item.photoSha! });
    if (!outcome.ok) return say(`${outcome.message}. ${count - done} still waiting.`);
    done++;
  }
  say("");
}

/** Online events, a one minute tick and the button are the three things that start the queue. */
export function watchQueue(): () => void {
  const go = () => void runQueue(false);
  window.addEventListener("online", go);
  const timer = window.setInterval(go, 60_000);
  go();
  return () => {
    window.removeEventListener("online", go);
    window.clearInterval(timer);
  };
}

export interface Sentence {
  text: string;
  by: string;
}

/**
 * Report wording. Text only, no photo. PREFER_IN_CLOUD falls back by itself on a dead link, but a
 * timeout throws AbortError (FINDINGS.md Q2), so that case calls the device model explicitly.
 */
export async function wordSentence(row: ReportRow): Promise<Sentence> {
  const facts = plainSentence(row);
  const fallback: Sentence = { text: facts, by: "written by code" };
  const s = start();
  const device = await deviceState({ expectedInputs: [{ type: "text", languages: ["en"] }] });
  if (!s.cloud && device !== "available") return fallback;
  const timeout = setting("wording_timeout_ms");
  const name = setting("cloud_model");
  const prompt = `Facts: ${facts}`;
  const check = (raw: string, by: string): Sentence => {
    const text = houseStyle(raw);
    return sentenceKeepsFacts(text, facts) ? { text, by } : { text: facts, by: "written by code, model sentence rejected" };
  };
  const onDevice = async (by: string): Promise<Sentence> => {
    if ((await deviceState({ expectedInputs: [{ type: "text", languages: ["en"] }] })) !== "available") return fallback;
    const settle = open("report wording", "PREFER_ON_DEVICE", row.itemId, 0);
    const model = getGenerativeModel(s.ai, {
      mode: InferenceMode.ONLY_ON_DEVICE,
      inCloudParams: { model: name },
      onDeviceParams: { createOptions: { initialPrompts: [{ role: "system", content: [{ type: "text", value: REPORT_SYSTEM }] }] } as never },
    });
    const t0 = performance.now();
    try {
      const r = await model.generateContent(prompt);
      settle({ mode: "ONLY_ON_DEVICE", source: "on_device", ms: Math.round(performance.now() - t0), ok: true, note: by });
      return check(r.response.text(), by);
    } catch (e) {
      settle({ mode: "ONLY_ON_DEVICE", source: "none", ms: Math.round(performance.now() - t0), ok: false, note: (e as Error).message });
      return fallback;
    }
  };
  if (!s.cloud) return onDevice("written on this device");
  const settle = open("report wording", "PREFER_IN_CLOUD", row.itemId, prompt.length);
  const t0 = performance.now();
  try {
    const model = getGenerativeModel(s.ai, { mode: InferenceMode.PREFER_IN_CLOUD, inCloudParams: { model: name, systemInstruction: REPORT_SYSTEM } });
    const r = await model.generateContent(prompt, { timeout });
    const source = r.response.inferenceSource === InferenceSource.ON_DEVICE ? "on_device" : "in_cloud";
    settle({ source, ms: Math.round(performance.now() - t0), ok: true, bytesSent: source === "in_cloud" ? prompt.length : 0, note: "Sentence written" });
    return check(r.response.text(), source === "in_cloud" ? "written in the cloud" : "written on this device by SDK fallback");
  } catch (e) {
    const timedOut = isTimeout(e);
    settle({ source: "none", ms: Math.round(performance.now() - t0), ok: false, note: timedOut ? `Timed out after ${timeout} ms` : (e as Error).message });
    return timedOut ? onDevice("written on this device after the cloud timed out") : fallback;
  }
}

/** Optional hint while adding an item. Text only, so the PREFER_ON_DEVICE router is harmless here. */
export async function suggestClass(description: string): Promise<{ itemClass: ItemClass; source: string } | null> {
  const s = start();
  const device = await deviceState({ expectedInputs: [{ type: "text", languages: ["en"] }] });
  if (!s.cloud && device !== "available") return null;
  const settle = open("class hint", "PREFER_ON_DEVICE", null, 0);
  const t0 = performance.now();
  try {
    const model = getGenerativeModel(s.ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams: { model: setting("cloud_model") } });
    const r = await model.generateContent(`Answer with one word from this list: ${ITEM_CLASSES.join(", ")}. Which is "${description.slice(0, 120)}"?`, { timeout: setting("wording_timeout_ms") });
    const source = r.response.inferenceSource === InferenceSource.ON_DEVICE ? "on_device" : "in_cloud";
    const word = r.response.text().toLowerCase();
    const itemClass = ITEM_CLASSES.find((c) => word.includes(c)) ?? null;
    settle({ source, ms: Math.round(performance.now() - t0), ok: true, bytesSent: source === "in_cloud" ? description.length : 0, note: itemClass ?? "No class in answer" });
    return itemClass ? { itemClass, source } : null;
  } catch (e) {
    settle({ source: "none", ms: Math.round(performance.now() - t0), ok: false, note: (e as Error).message });
    return null;
  }
}
