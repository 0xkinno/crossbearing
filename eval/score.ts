/**
 * Scores committed raw runs against the reviewed truth. No keys, no network, runs in CI.
 *   node eval/score.ts heldout eval/runs/<file>.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parsePrinted, type PrintedDate } from "../core/src/dates.ts";
import { decide, type Reading } from "../core/src/fix.ts";
import { RULES } from "../core/src/rules.ts";
import type { DateRole } from "../core/src/schema.ts";

export interface Truth {
  id: string;
  file: string;
  sha256: string;
  itemClass: string;
  printedText: string;
  role: DateRole;
  y: number | null;
  m: number | null;
  readable: boolean;
  reviewedAt: string;
}

export interface RunRow {
  id: string;
  configuration: "nano-plain" | "nano-crossbearing" | "cloud-plain" | "cloud-crossbearing";
  reading: { printedText: string; role: DateRole; readable: boolean } | null;
  error?: string;
  ms: number;
  bytesSent: number;
  tokens: { input: number; output: number } | null;
}

type Outcome = "correct" | "wrong" | "abstained";

function dateOf(row: RunRow | undefined): { date: PrintedDate; role: DateRole } | null {
  if (!row?.reading?.readable) return null;
  const p = parsePrinted(row.reading.printedText);
  return p.kind === "date" ? { date: p.date, role: row.reading.role } : null;
}

export function judge(row: RunRow | undefined, truth: Truth): Outcome {
  const got = dateOf(row);
  if (!got) return "abstained";
  return truth.readable && got.date.y === truth.y && got.date.m === truth.m ? "correct" : "wrong";
}

export interface Misses {
  id: string;
  kind: "silent error" | "false dispute" | "caught";
  truth: string;
  device: string;
  cloud: string;
}

export function crossScore(truths: Truth[], rows: RunRow[], device: RunRow["configuration"], cloud: RunRow["configuration"]) {
  const find = (id: string, c: RunRow["configuration"]) => rows.find((r) => r.id === id && r.configuration === c);
  const single = { wrongUnflagged: 0, abstained: 0, correct: 0 };
  const alone = { wrongUnflagged: 0, abstained: 0, correct: 0 };
  const cross = { silentErrors: 0, caught: 0, falseDisputes: 0, noDate: 0, fixes: 0 };
  const detail: Misses[] = [];
  for (const t of truths) {
    const d = find(t.id, device);
    const c = find(t.id, cloud);
    const dj = judge(d, t);
    const cj = judge(c, t);
    for (const [bucket, outcome] of [[single, dj], [alone, cj]] as const) {
      if (outcome === "wrong") bucket.wrongUnflagged++;
      else bucket[outcome]++;
    }
    const a = dateOf(d);
    const b = dateOf(c);
    const note = (kind: Misses["kind"]) =>
      detail.push({ id: t.id, kind, truth: t.readable ? `${t.y}-${t.m}` : "unreadable", device: d?.reading?.printedText ?? "", cloud: c?.reading?.printedText ?? "" });
    if (!a || !b) {
      cross.noDate++;
      continue;
    }
    if (a.date.y === b.date.y && a.date.m === b.date.m && a.role === b.role) {
      cross.fixes++;
      if (dj === "wrong") {
        cross.silentErrors++;
        note("silent error");
      }
    } else if (dj === "wrong" || cj === "wrong") {
      cross.caught++;
      note("caught");
      if (dj === "correct") cross.falseDisputes++;
    } else {
      cross.falseDisputes++;
      note("false dispute");
    }
  }
  return { photos: truths.length, single, cloudAlone: alone, cross, detail };
}

const percentile = (values: number[], q: number): number => {
  if (values.length === 0) return 0;
  const s = [...values].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.floor(q * s.length))]!;
};

export function cost(rows: RunRow[]) {
  return (["nano-plain", "nano-crossbearing", "cloud-plain", "cloud-crossbearing"] as const).map((configuration) => {
    const mine = rows.filter((r) => r.configuration === configuration);
    return {
      configuration,
      calls: mine.length,
      medianMs: percentile(mine.map((r) => r.ms), 0.5),
      p90Ms: percentile(mine.map((r) => r.ms), 0.9),
      bytesSent: mine.reduce((n, r) => n + r.bytesSent, 0),
      inputTokens: mine.reduce((n, r) => n + (r.tokens?.input ?? 0), 0),
      outputTokens: mine.reduce((n, r) => n + (r.tokens?.output ?? 0), 0),
    };
  });
}

/** The first third by photo hash is for writing prompts. The rest is run once at the end. */
export function split(truths: Truth[]): { dev: Truth[]; heldout: Truth[] } {
  const ordered = [...truths].sort((a, b) => a.sha256.localeCompare(b.sha256));
  const cut = Math.floor(ordered.length / 3);
  return { dev: ordered.slice(0, cut), heldout: ordered.slice(cut) };
}

/** One brain alone. Where no month can be known, abstaining is the right answer. */
export function alone(truths: Truth[], rows: RunRow[], configuration: RunRow["configuration"]) {
  const out = { configuration, photos: truths.length, correct: 0, wrong: 0, missed: 0, rightlyAbstained: 0, failedCalls: 0 };
  const misses: { id: string; outcome: string; truth: string; read: string }[] = [];
  for (const t of truths) {
    const row = rows.find((r) => r.id === t.id && r.configuration === configuration);
    if (!row || row.error) out.failedCalls++;
    const verdict = judge(row, t);
    const truth = t.readable ? `${t.y}-${t.m}` : "no knowable month";
    const read = row?.reading?.printedText ?? row?.error ?? "";
    if (verdict === "correct") out.correct++;
    else if (verdict === "abstained" && !t.readable) out.rightlyAbstained++;
    else {
      if (verdict === "wrong") out.wrong++;
      else out.missed++;
      misses.push({ id: t.id, outcome: verdict, truth, read });
    }
  }
  return { ...out, misses };
}

/** What one reading would have done alone: a usable date, right or wrong in month or in meaning. */
export function actedOn(truths: Truth[], rows: RunRow[], configuration: RunRow["configuration"]) {
  const out = { usable: 0, wrongMonth: 0, wrongMeaning: 0, sentBack: 0 };
  for (const t of truths) {
    const row = rows.find((r) => r.id === t.id && r.configuration === configuration);
    const got = dateOf(row);
    if (!got) out.sentBack++;
    else {
      out.usable++;
      if (judge(row, t) === "wrong") out.wrongMonth++;
      else if (got.role !== t.role) out.wrongMeaning++;
    }
  }
  return out;
}

/** The two bearings through the same decision function the app runs. */
export function appOutcomes(truths: (Truth & { itemClass: string })[], rows: RunRow[], today: string) {
  const items = truths.map((t) => {
    const readings: Reading[] = [];
    for (const [bearing, configuration, source] of [["device", "nano-crossbearing", "on_device"], ["cloud", "cloud-crossbearing", "in_cloud"]] as const) {
      const r = rows.find((x) => x.id === t.id && x.configuration === configuration)?.reading;
      if (r) readings.push({ id: bearing, bearing, source, printedText: r.printedText, role: r.role, abstained: !r.readable });
    }
    const fix = decide({ readings, rule: RULES[t.itemClass as keyof typeof RULES], eta: today, today, marginDays: 0 });
    const fixed = fix.date !== null;
    const correct = fixed ? t.readable && fix.date!.y === t.y && fix.date!.m === t.m && fix.device!.role === t.role : null;
    return {
      id: t.id,
      status: fix.status,
      reason: fix.reason,
      correct,
      device: fix.device?.printedText ?? "",
      deviceRole: fix.device?.role ?? "unknown",
      cloud: fix.cloud?.printedText ?? "",
      cloudRole: fix.cloud?.role ?? "unknown",
      truthRole: t.role,
    };
  });
  const count = (f: (i: (typeof items)[number]) => boolean) => items.filter(f).length;
  return {
    fixes: count((i) => i.correct !== null),
    fixesCorrect: count((i) => i.correct === true),
    wrongFixes: count((i) => i.correct === false),
    monthDisputes: count((i) => i.status === "COCKED_HAT" && !i.reason.includes("date means")),
    meaningDisputes: count((i) => i.status === "COCKED_HAT" && i.reason.includes("date means")),
    noDate: count((i) => i.status === "NO_DATE"),
    items,
  };
}

const truthFile = (p: string) => readFileSync(p, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Truth);

if (process.argv[1]?.endsWith("score.ts") && process.argv[2] === "cross-generated") {
  // Two bearings on the generated images: a device run and a cloud run of the same files.
  const [devicePath, cloudPath] = process.argv.slice(3) as [string, string];
  const load = (p: string) => JSON.parse(readFileSync(p, "utf8")) as { rows: RunRow[]; ranAt: string; userAgent: string };
  const device = load(devicePath);
  const rows = [...device.rows.filter((r) => r.configuration.startsWith("nano")), ...load(cloudPath).rows.filter((r) => r.configuration.startsWith("cloud"))];
  const truths = truthFile("eval/generated/truth.jsonl");
  const result = {
    set: "generated images, not photographs",
    deviceRun: devicePath.replace(/\\/g, "/"),
    cloudRun: cloudPath.replace(/\\/g, "/"),
    ranAt: device.ranAt,
    deviceBrowser: device.userAgent,
    ...crossScore(truths, rows, "nano-crossbearing", "cloud-crossbearing"),
    app: appOutcomes(truths as (Truth & { itemClass: string })[], rows, device.ranAt.slice(0, 10)),
    actedOn: { device: actedOn(truths, rows, "nano-crossbearing"), cloud: actedOn(truths, rows, "cloud-crossbearing") },
    devicePlain: alone(truths, rows, "nano-plain"),
    deviceOurs: alone(truths, rows, "nano-crossbearing"),
    cost: cost(rows).filter((c) => c.calls > 0),
  };
  mkdirSync("eval/results", { recursive: true });
  writeFileSync("eval/results/generated-cross.json", JSON.stringify(result, null, 2) + "\n");
  const { items, ...app } = result.app;
  console.log(JSON.stringify({ photos: result.photos, app, actedOn: result.actedOn }, null, 2));
} else if (process.argv[1]?.endsWith("score.ts") && process.argv[2] === "generated") {
  const runPath = process.argv[3]!;
  const record = JSON.parse(readFileSync(runPath, "utf8")) as { rows: RunRow[]; ranAt: string; cloudModel: string; promptVersion: string };
  const truths = truthFile("eval/generated/truth.jsonl");
  const result = {
    set: "generated images, not photographs",
    run: runPath.replace(/\\/g, "/"),
    ranAt: record.ranAt,
    cloudModel: record.cloudModel,
    promptVersion: record.promptVersion,
    plain: alone(truths, record.rows, "cloud-plain"),
    crossbearing: alone(truths, record.rows, "cloud-crossbearing"),
    cost: cost(record.rows).filter((c) => c.calls > 0),
  };
  mkdirSync("eval/results", { recursive: true });
  writeFileSync("eval/results/generated.json", JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify(result, null, 2));
} else if (process.argv[1]?.endsWith("score.ts")) {
  const [which, runPath] = process.argv.slice(2);
  if ((which !== "dev" && which !== "heldout") || !runPath || !existsSync("eval/truth.jsonl")) {
    console.error("usage: node eval/score.ts dev|heldout eval/runs/<file>.json  (needs eval/truth.jsonl)");
    process.exit(1);
  }
  const truths = readFileSync("eval/truth.jsonl", "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l) as Truth);
  const rows = (JSON.parse(readFileSync(runPath, "utf8")) as { rows: RunRow[] }).rows;
  const subset = split(truths)[which];
  const result = {
    split: which,
    run: runPath.replace(/\\/g, "/"),
    ...crossScore(subset, rows, "nano-crossbearing", "cloud-crossbearing"),
    counterfactualPlainPrompt: crossScore(subset, rows, "nano-plain", "cloud-plain"),
    cost: cost(rows.filter((r) => subset.some((t) => t.id === r.id))),
  };
  mkdirSync("eval/results", { recursive: true });
  writeFileSync(`eval/results/${which}.json`, JSON.stringify(result, null, 2) + "\n");
  console.log(JSON.stringify({ split: which, photos: result.photos, single: result.single, cross: result.cross }, null, 2));
}
