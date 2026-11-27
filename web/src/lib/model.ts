/** The voyage record and the pure rules for reading it. No browser or Firebase code here. */
import { decide, rectify, RULES, type DateRole, type Fix, type ItemClass, type Reading } from "@crossbearing/core";

export interface Ship {
  id: string;
  name: string;
  etaPort: string;
  /** ISO date of arrival. */
  eta: string;
  etaTime: string;
}

export interface Item {
  id: string;
  tag: string;
  itemClass: ItemClass;
  deck: string;
  location: string;
  /** SHA-256 of the photo the current readings belong to. Null until a photo is taken. */
  photoSha: string | null;
  /** Counts physical replacements of this item. */
  generation: number;
  /** The date the removed item carried, kept for the before and after record. */
  replacedDate?: string;
  createdAt: number;
}

export interface StoredReading extends Reading {
  itemId: string;
  photoSha: string;
  /** Which physical item in this position the reading belongs to. */
  generation: number;
  ms: number;
  bytesSent: number;
  model: string;
  promptVersion: string;
  client: "web" | "android";
  createdAt: number;
  officer?: string;
}

export interface LedgerEntry {
  id: string;
  itemId: string | null;
  task: "device bearing" | "cloud bearing" | "report wording" | "class hint";
  mode: "ONLY_ON_DEVICE" | "ONLY_IN_CLOUD" | "PREFER_IN_CLOUD" | "PREFER_ON_DEVICE";
  source: "on_device" | "in_cloud" | "none" | "pending";
  bytesSent: number;
  ms: number;
  ok: boolean | null;
  note: string;
  createdAt: number;
}

export interface Voyage {
  ship: Ship;
  items: Item[];
  readings: StoredReading[];
  ledger: LedgerEntry[];
}

export type Sabotage = "device-month" | "both-same" | null;

export function parseSabotage(search: string): Sabotage {
  const v = new URLSearchParams(search).get("sabotage");
  return v === "device-month" || v === "both-same" ? v : null;
}

function shiftMonth(printed: string, by: number): string {
  const turn = (m: string) => String(((Number(m) - 1 + by + 12) % 12) + 1).padStart(2, "0");
  const yearFirst = /\b(20\d{2})([\/.\-])(0?[1-9]|1[0-2])\b/;
  if (yearFirst.test(printed)) return printed.replace(yearFirst, (_, y: string, sep: string, m: string) => `${y}${sep}${turn(m)}`);
  const numeric = /\b(0?[1-9]|1[0-2])([\/.\-])(\d{4}|\d{2})\b/;
  if (numeric.test(printed)) {
    return printed.replace(numeric, (_, m: string, sep: string, y: string) => `${turn(m)}${sep}${y}`);
  }
  const names = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  return printed.replace(new RegExp(`\\b(${names.join("|")})[A-Z]*`, "i"), (_, n: string) => {
    return names[(names.indexOf(n.toUpperCase()) + by + 12) % 12]!;
  });
}

function bumpYear(printed: string, by: number): string {
  return printed.replace(/\b(20\d{2})\b/, (y) => String(Number(y) + by));
}

/** Deliberately corrupts readings for the demonstration. The stored record is never changed. */
export function applySabotage(readings: StoredReading[], mode: Sabotage): StoredReading[] {
  if (!mode) return readings;
  return readings.map((r) => {
    if (r.abstained || r.bearing === "officer") return r;
    if (mode === "device-month" && r.bearing === "device") return { ...r, printedText: shiftMonth(r.printedText, 1) };
    if (mode === "both-same") return { ...r, printedText: bumpYear(r.printedText, 3) };
    return r;
  });
}

/** Only readings of the photo on file count. A new photo starts a new pair of bearings. */
export function currentReadings(item: Item, readings: StoredReading[]): StoredReading[] {
  if (!item.photoSha) return [];
  return readings
    .filter((r) => r.itemId === item.id && r.photoSha === item.photoSha && r.generation === item.generation)
    .sort((a, b) => a.createdAt - b.createdAt);
}

export function fixFor(
  item: Item,
  readings: StoredReading[],
  eta: string,
  today: string,
  marginDays: number,
  sabotage: Sabotage = null,
): Fix {
  const fix = decide({
    readings: applySabotage(currentReadings(item, readings), sabotage),
    rule: RULES[item.itemClass],
    eta,
    today,
    marginDays,
  });
  return item.generation > 0 ? rectify(fix) : fix;
}

/** Photos that have no cloud reading yet, oldest first. */
export function awaitingCloud(voyage: Voyage): Item[] {
  return voyage.items.filter(
    (item) => item.photoSha && !currentReadings(item, voyage.readings).some((r) => r.bearing === "cloud"),
  );
}

export function officerReading(item: Item, printedText: string, role: DateRole, officer: string, now: number): StoredReading {
  return {
    id: `officer-${item.id}-${now}`,
    itemId: item.id,
    photoSha: item.photoSha!,
    generation: item.generation,
    bearing: "officer",
    source: "officer",
    printedText,
    role,
    abstained: false,
    ms: 0,
    bytesSent: 0,
    model: "officer",
    promptVersion: "none",
    client: "web",
    createdAt: now,
    officer,
  };
}

export function todayIso(now = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function hoursToPilot(ship: Ship, now = Date.now()): { hours: number; minutes: number } {
  const at = Date.parse(`${ship.eta}T${ship.etaTime || "00:00"}`);
  const left = Math.max(0, Math.floor((at - now) / 60_000));
  return { hours: Math.floor(left / 60), minutes: left % 60 };
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}
