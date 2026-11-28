// Writes docs/FACTS.json from raw results. Every number the app and README show comes from here.
// With --check it fails when the committed file does not match what the raw results produce.
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const read = (p) => readFileSync(p, "utf8").replace(/\r\n/g, "\n");
const json = (p) => JSON.parse(read(p));
const lines = (p) => (existsSync(p) ? read(p).split("\n").filter(Boolean) : []);

const licences = lines("eval/photos/LICENSES.csv").slice(1);
const truth = lines("eval/truth.jsonl");
const router = json("findings/results/stubbed.json").results;
const live = json("findings/results/live-2026-11-27.json");
const heldout = existsSync("eval/results/heldout.json") ? json("eval/results/heldout.json") : null;

// A scored file must come from a committed raw run, never from an edit.
if (heldout && !existsSync(heldout.run)) {
  console.error(`eval/results/heldout.json names a run that is not committed: ${heldout.run}`);
  process.exit(1);
}

// Cloud reading on the generated images: scored file, raw run and registered truth must agree.
function generatedFacts() {
  if (!existsSync("eval/results/generated.json")) return null;
  const scored = json("eval/results/generated.json");
  const run = json(scored.run);
  const truths = lines("eval/generated/truth.jsonl").map((l) => JSON.parse(l));
  const row = (id, c) => run.rows.find((r) => r.id === id && r.configuration === c);
  const verdict = (side, t) => {
    const miss = scored[side].misses.find((m) => m.id === t.id);
    if (miss) return miss.outcome === "wrong" ? "wrong" : "unreadable";
    return t.readable ? "correct" : "rightly abstained";
  };
  const items = truths.map((t) => ({
    id: t.id,
    note: t.note,
    printed: t.printedText,
    plain: (row(t.id, "cloud-plain")?.reading?.printedText ?? "").replace(/\s+/g, " ").slice(0, 70),
    plainVerdict: verdict("plain", t),
    ours: row(t.id, "cloud-crossbearing")?.reading?.printedText ?? "",
    oursVerdict: verdict("crossbearing", t),
  }));
  const pick = ({ correct, wrong, missed, rightlyAbstained, failedCalls }) => ({ correct, wrong, missed, rightlyAbstained, failedCalls });
  const cost = (c) => scored.cost.find((x) => x.configuration === c);
  return {
    photos: truths.length,
    on: scored.ranAt.slice(0, 10),
    model: scored.cloudModel,
    promptVersion: scored.promptVersion,
    plain: { ...pick(scored.plain), medianMs: cost("cloud-plain").medianMs, outputTokens: cost("cloud-plain").outputTokens },
    crossbearing: { ...pick(scored.crossbearing), medianMs: cost("cloud-crossbearing").medianMs, outputTokens: cost("cloud-crossbearing").outputTokens },
    rolesMatched: truths.filter((t) => row(t.id, "cloud-crossbearing")?.reading?.role === t.role).length,
    items,
  };
}

// Both bearings on the generated images. The scored file must name committed runs.
function crossFacts() {
  if (!existsSync("eval/results/generated-cross.json")) return null;
  const scored = json("eval/results/generated-cross.json");
  for (const run of [scored.deviceRun, scored.cloudRun]) {
    if (!existsSync(run)) {
      console.error(`eval/results/generated-cross.json names a run that is not committed: ${run}`);
      process.exit(1);
    }
  }
  const meta = json(scored.deviceRun.replace(/\.json$/, ".meta.json"));
  const device = json(scored.deviceRun).rows;
  const cost = (c) => scored.cost.find((x) => x.configuration === c);
  const pick = ({ correct, wrong, missed, rightlyAbstained, failedCalls }) => ({ correct, wrong, missed, rightlyAbstained, failedCalls });
  const { items, ...app } = scored.app;
  return {
    photos: scored.photos,
    on: scored.ranAt.slice(0, 10),
    machine: meta.machine,
    model: meta.model,
    ...app,
    actedOn: scored.actedOn,
    devicePlain: { ...pick(scored.devicePlain), medianMs: cost("nano-plain").medianMs },
    deviceOurs: { ...pick(scored.deviceOurs), medianMs: cost("nano-crossbearing").medianMs },
    cloudMedianMs: cost("cloud-crossbearing").medianMs,
    deviceBytesSent: cost("nano-plain").bytesSent + cost("nano-crossbearing").bytesSent,
    deviceCalls: device.length,
    deviceFailedCalls: device.filter((r) => r.error).length,
    items: items.map((i) => ({ id: i.id, status: i.status, reason: i.reason, device: i.device.replace(/\s+/g, " "), deviceRole: i.deviceRole })),
  };
}

// Both models live on the deployed app: counted from the saved record, never typed.
function liveBothFacts() {
  const record = json("findings/results/live-2026-11-28.json");
  const trap = record.judgeWalk.filter((r) => r.case.startsWith("trap"));
  const items = record.offlineThenOnline.flatMap((run) => run.items);
  const count = (status) => items.filter((i) => i.online.status === status).length;
  return {
    on: record.ranAt.slice(0, 10),
    trapReads: trap.length,
    trapBothRight: trap.filter((r) => r.device === "03/2026" && r.cloud === "03/2026").length,
    offlineItems: items.length,
    readOffline: items.filter((i) => i.offline.device && !i.offline.cloud).length,
    fixes: count("FIX"),
    cockedHats: count("COCKED HAT: LOOK AGAIN"),
    slowestSecondsAfterReconnect: Math.max(...items.map((i) => i.online.secondsAfterThisStep)),
  };
}

const facts = {
  dataset: { photos: licences.length, reviewed: truth.length },
  heldout: heldout ? { photos: heldout.photos, single: heldout.single, cross: heldout.cross } : null,
  router: {
    questions: 11,
    onlyOnDeviceWithoutApi: { requests: router.Q10_firefox.cloudRequests, source: router.Q10_firefox.answer.source },
    slowLink: { errorName: router.Q2.answer.errorName, ms: router.Q2.answer.ms },
    networkDown: { source: router.Q1.answer.source, ms: router.Q1.answer.ms },
  },
  live: {
    on: live.probe.ranAt.slice(0, 10),
    trap: {
      printed: live.judgeWalk.trap.printed,
      asked: live.judgeWalk.trap.stickerAsked,
      reads: live.judgeWalk.trap.reads.length,
      correct: live.judgeWalk.trap.reads.filter((r) => r === live.judgeWalk.trap.printed).length,
    },
    // Both entries of the two device voyage, as its ledger listed them.
    voyage: {
      cloudMs: live.afterSignInEnabled.voyage.cloudBearing.ms,
      cloudBytes: live.afterSignInEnabled.voyage.cloudBearing.bytesSent,
      inputTokens: live.afterSignInEnabled.voyage.cloudBearing.inputTokens,
      outputTokens: live.afterSignInEnabled.voyage.cloudBearing.outputTokens,
    },
    models: live.afterSignInEnabled.cloud.map((m) => ({ model: m.model, ok: m.ok, ms: m.ms })),
  },
  generated: generatedFacts(),
  cross: crossFacts(),
  liveBoth: liveBothFacts(),
  tests: {
    vectors: {
      dates: json("spec/vectors/dates.json").length,
      fix: json("spec/vectors/fix.json").cases.length,
    },
  },
};

const text = `${JSON.stringify(facts, null, 2)}\n`;
const target = "docs/FACTS.json";
if (process.argv.includes("--check")) {
  if (!existsSync(target) || read(target) !== text) {
    console.error("docs/FACTS.json is stale. Run: npm run facts");
    process.exit(1);
  }
  console.log("docs/FACTS.json is current.");
} else {
  writeFileSync(target, text);
  console.log(text);
}
