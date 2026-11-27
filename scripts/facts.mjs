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
