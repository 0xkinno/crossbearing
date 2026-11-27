/**
 * The sample voyage. Every reading here was written by hand to show the screens and the decision
 * rules. It is NOT a recorded model run, and the app says so on every screen that shows it. A
 * recorded run replaces it when `recorded.json` holds one (see HUMAN_ONLY.md).
 */
import { PROMPT_VERSION, type DateRole, type ItemClass } from "@crossbearing/core";
import type { Item, StoredReading, Voyage } from "../lib/model.ts";

export const DAY = 86_400_000;

type Row = [
  tag: string,
  itemClass: ItemClass,
  deck: string,
  location: string,
  role: DateRole,
  /** Months from today for the date on the label. */
  offset: number,
  style: "slash" | "name" | "dot" | "dash",
  /** What the cloud reading does relative to the device reading. */
  cloud: "agrees" | "month" | "unreadable" | "pending",
];

const ROWS: Row[] = [
  ["LR-01", "liferaft", "Boat deck", "Port davit", "next_service", 7, "slash", "agrees"],
  ["LR-02", "liferaft", "Boat deck", "Starboard davit", "next_service", 0, "name", "agrees"],
  ["HR-01", "hru", "Boat deck", "Port raft cradle", "expiry", 14, "slash", "agrees"],
  ["HR-02", "hru", "Boat deck", "Starboard raft cradle", "expiry", 9, "name", "agrees"],
  ["LT-01", "light", "Boat deck", "Lifebuoy, port quarter", "expiry", 21, "dash", "agrees"],
  ["EP-01", "epirb", "Bridge", "Port bridge wing", "expiry", 18, "name", "agrees"],
  ["FL-01", "pyrotechnic", "Bridge", "Flare locker, rockets", "expiry", -1, "slash", "agrees"],
  ["FL-02", "pyrotechnic", "Bridge", "Flare locker, hand flares", "expiry", 16, "dot", "month"],
  ["FL-03", "pyrotechnic", "Bridge", "Flare locker, smoke", "expiry", 11, "slash", "agrees"],
  ["LT-02", "light", "Bridge", "Lifebuoy, bridge wing", "expiry", 8, "slash", "agrees"],
  ["FE-01", "extinguisher", "Bridge", "Chart room door", "last_service", -5, "slash", "agrees"],
  ["FE-02", "extinguisher", "Accommodation", "A deck alleyway", "next_service", 6, "name", "agrees"],
  ["FE-03", "extinguisher", "Accommodation", "Galley entrance", "next_service", 4, "slash", "month"],
  ["FE-04", "extinguisher", "Accommodation", "Mess room", "last_service", -3, "name", "agrees"],
  ["FE-05", "extinguisher", "Engine room", "Control room", "next_service", 5, "dot", "agrees"],
  ["FE-06", "extinguisher", "Engine room", "Purifier flat", "next_service", 10, "slash", "unreadable"],
  ["FE-07", "extinguisher", "Engine room", "Workshop", "last_service", -2, "slash", "pending"],
  ["LT-03", "light", "Accommodation", "Lifejacket station", "expiry", 13, "slash", "pending"],
];

const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];

export function printed(now: number, offset: number, style: Row[6]): string {
  const d = new Date(now);
  const total = d.getFullYear() * 12 + d.getMonth() + offset;
  const y = Math.floor(total / 12);
  const m = total % 12;
  const mm = String(m + 1).padStart(2, "0");
  if (style === "name") return `${MONTHS[m]} ${y}`;
  if (style === "dot") return `${mm}.${y}`;
  if (style === "dash") return `${y}-${mm}`;
  return `${mm}/${y}`;
}

function iso(ms: number): string {
  const d = new Date(ms);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function sampleVoyage(now = Date.now()): Voyage {
  const items: Item[] = [];
  const readings: StoredReading[] = [];
  const ledger: Voyage["ledger"] = [];
  ROWS.forEach(([tag, itemClass, deck, location, role, offset, style, cloud], index) => {
    const id = tag.toLowerCase();
    const photoSha = `sample-${id}`;
    const at = now - (ROWS.length - index) * 60_000;
    items.push({ id, tag, itemClass, deck, location, photoSha, generation: 0, createdAt: at });
    const base = { itemId: id, photoSha, generation: 0, bytesSent: 0, promptVersion: PROMPT_VERSION, client: "web" as const, role };
    const deviceText = printed(now, offset, style);
    readings.push({ ...base, id: `${id}-d`, bearing: "device", source: "on_device", printedText: deviceText, abstained: false, ms: 0, model: "hand-written sample", createdAt: at });
    if (cloud === "pending") return;
    const cloudText = cloud === "unreadable" ? "" : printed(now, cloud === "month" ? offset + 5 : offset, "slash");
    readings.push({ ...base, id: `${id}-c`, bearing: "cloud", source: "in_cloud", printedText: cloudText, abstained: cloudText === "", ms: 0, model: "hand-written sample", createdAt: at + 1000 });
  });
  const eta = now + 40 * 3_600_000;
  const at = new Date(eta);
  return {
    ship: {
      id: "sample",
      name: "MV Meridian Trader",
      etaPort: "Rotterdam",
      eta: iso(eta),
      etaTime: `${String(at.getHours()).padStart(2, "0")}:${String(at.getMinutes()).padStart(2, "0")}`,
    },
    items,
    readings,
    ledger,
  };
}
