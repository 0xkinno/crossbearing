import "@fontsource/instrument-serif/400.css";
import "@fontsource-variable/geist";
import "@fontsource-variable/geist-mono";
import "./styles.css";
import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { getTemplateGenerativeModel } from "firebase/ai";
import { fetchAndActivate } from "firebase/remote-config";
import { cloudModel, deviceModel, deviceState, prepareDevice, takeCloudBearing, takeDeviceBearing, LANGUAGES } from "./ai/bearings.ts";
import { toJpeg } from "./ai/jpeg.ts";
import { probeAppCheck, setting, signIn, start } from "./lib/firebase.ts";
import { labelPhoto, labelSvg } from "./art/art.tsx";

const CLOUD_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash", "gemini-4-hydrogen"];
const out = document.getElementById("out")!;
const results: Record<string, unknown> = {};

async function check(name: string, f: () => Promise<unknown>) {
  const t0 = performance.now();
  try {
    const value = await f();
    results[name] = { ok: true, ms: Math.round(performance.now() - t0), value };
  } catch (e) {
    results[name] = { ok: false, ms: Math.round(performance.now() - t0), error: `${(e as Error).name}: ${(e as Error).message}`.slice(0, 400) };
  }
  out.textContent = JSON.stringify(results, null, 2);
}

document.getElementById("run")!.addEventListener("click", async () => {
  const s = start();
  results.environment = {
    ranAt: new Date().toISOString(),
    userAgent: navigator.userAgent,
    configured: s.cloud,
    storage: await navigator.storage?.estimate?.(),
    deviceMemory: (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? null,
  };
  // The download needs this click, so it goes first.
  await check("deviceAvailabilityBefore", () => deviceState(LANGUAGES));
  await check("deviceDownload", async () => {
    await prepareDevice(s.ai, setting("cloud_model"), (p) => (out.textContent = `Downloading the on-device model ${Math.round(p * 100)}%`));
    return deviceState(LANGUAGES);
  });
  const label = await toJpeg(await labelPhoto(labelSvg("ROCKET PARACHUTE FLARE", "EXPIRY DATE", "08/2028")));
  await check("deviceImageRead", async () => {
    const r = await takeDeviceBearing(() => deviceModel(s.ai, setting("cloud_model")), label.base64);
    return { source: r.source, ms: r.ms, raw: r.raw };
  });
  if (s.cloud) {
    await check("anonymousAuth", async () => ({ signedIn: Boolean(await signIn()) }));
    await check("appCheck", probeAppCheck);
    await check("remoteConfig", async () => ({ activated: await fetchAndActivate(s.rc!), cloud_model: setting("cloud_model") }));
    for (const model of CLOUD_MODELS) {
      await check(`cloud:${model}`, async () => {
        const r = await takeCloudBearing(() => cloudModel(s.ai, model), label.base64, 30_000);
        return { source: r.source, ms: r.ms, raw: r.raw, tokens: r.tokens };
      });
    }
    await check("serverPromptTemplate", async () => {
      const r = await getTemplateGenerativeModel(s.ai).generateContent({ templateId: "crossbearing-probe", templateVariables: {} });
      return r.response.text().slice(0, 120);
    });
    await check("firestoreWrite", async () => {
      const ref = await addDoc(collection(s.db!, "probes"), { results: JSON.stringify(results).slice(0, 20000), createdAt: serverTimestamp() });
      return ref.id;
    });
  } else {
    results.cloud = "This build has no Firebase project, so no cloud check ran.";
  }
  out.textContent = JSON.stringify(results, null, 2);
  (document.getElementById("save") as HTMLButtonElement).disabled = false;
  (document.getElementById("copy") as HTMLButtonElement).disabled = false;
  const before = results.deviceAvailabilityBefore as { value?: string } | undefined;
  const read = results.deviceImageRead as { ok: boolean } | undefined;
  const summary = document.getElementById("summary")!;
  summary.hidden = false;
  summary.textContent = read?.ok
    ? "Finished. The on-device model read the test label here. The results file is in your Downloads folder."
    : `Finished. The on-device model did not read here (availability: ${before?.value ?? "unknown"}). The results file is in your Downloads folder.`;
  save();
});

function save(): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(results, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "crossbearing-probe.json";
  document.body.append(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

document.getElementById("save")!.addEventListener("click", save);
document.getElementById("copy")!.addEventListener("click", async () => {
  await navigator.clipboard.writeText(JSON.stringify(results, null, 2));
  document.getElementById("summary")!.textContent = "Results copied. Paste them into the chat.";
});
