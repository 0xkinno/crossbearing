/**
 * Scores committed raw runs against the reviewed truth. No keys, no network, runs in CI.
 *   node eval/score.ts heldout eval/runs/<file>.json
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { parsePrinted, type PrintedDate } from "../core/src/dates.ts";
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

if (process.argv[1]?.endsWith("score.ts")) {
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
