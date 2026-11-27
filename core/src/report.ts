import { formatDate } from "./dates.ts";
import { isReady, STATUS_LABEL, type Fix, type Status } from "./fix.ts";
import { RULES, RULES_NOTICE, type ItemClass } from "./rules.ts";

export interface ReportItem {
  id: string;
  tag: string;
  itemClass: ItemClass;
  deck: string;
  location: string;
}

export interface ReportShip {
  name: string;
  etaPort: string;
  eta: string;
}

export interface ReportRow {
  itemId: string;
  tag: string;
  itemName: string;
  deck: string;
  location: string;
  pscCode: string;
  pscTitle: string;
  date: string;
  validUntil: string;
  status: Status;
  statusLabel: string;
  expired: boolean;
  lapsing: boolean;
  how: "two bearings" | "officer" | "replaced and re-read" | "open";
  ready: boolean;
}

export interface ReportModel {
  ship: ReportShip;
  preparedOn: string;
  officer: string;
  decks: { name: string; rows: ReportRow[] }[];
  counts: {
    total: number;
    ready: number;
    open: number;
    twoBearings: number;
    officer: number;
    rectified: number;
    expired: number;
    lapsing: number;
  };
  notice: string;
}

function howOf(fix: Fix): ReportRow["how"] {
  if (fix.status === "RECTIFIED") return "replaced and re-read";
  if (fix.status === "CONFIRMED_BY_OFFICER") return "officer";
  if (fix.via === "both" && fix.date) return "two bearings";
  return "open";
}

/** Every count is derived from the fixes. Nothing in the report is typed by hand. */
export function buildReport(
  ship: ReportShip,
  items: ReportItem[],
  fixes: Record<string, Fix | undefined>,
  preparedOn: string,
  officer: string,
): ReportModel {
  const rows: ReportRow[] = items.map((item) => {
    const rule = RULES[item.itemClass];
    const fix = fixes[item.id];
    return {
      itemId: item.id,
      tag: item.tag,
      itemName: rule.name,
      deck: item.deck,
      location: item.location,
      pscCode: rule.pscCode,
      pscTitle: rule.pscTitle,
      date: fix?.date ? formatDate(fix.date) : "not fixed",
      validUntil: fix?.validUntil ? formatDate(fix.validUntil) : "not fixed",
      status: fix?.status ?? "ONE_BEARING",
      statusLabel: fix ? STATUS_LABEL[fix.status] : "No bearing taken",
      expired: fix?.currency === "expired",
      lapsing: fix?.currency === "lapses_before_arrival",
      how: fix ? howOf(fix) : "open",
      ready: fix ? isReady(fix) : false,
    };
  });
  const names = [...new Set(rows.map((r) => r.deck))].sort();
  const count = (f: (r: ReportRow) => boolean) => rows.filter(f).length;
  return {
    ship,
    preparedOn,
    officer,
    decks: names.map((name) => ({
      name,
      rows: rows.filter((r) => r.deck === name).sort((a, b) => a.tag.localeCompare(b.tag)),
    })),
    counts: {
      total: rows.length,
      ready: count((r) => r.ready),
      open: count((r) => !r.ready),
      twoBearings: count((r) => r.how === "two bearings"),
      officer: count((r) => r.how === "officer"),
      rectified: count((r) => r.how === "replaced and re-read"),
      expired: count((r) => r.expired),
      lapsing: count((r) => r.lapsing),
    },
    notice: RULES_NOTICE,
  };
}

/** The sentence used when no model wording is available. */
export function plainSentence(row: ReportRow): string {
  const head = `${row.tag}, ${row.itemName}, ${row.location}`;
  if (row.how === "open") return `${head}: ${row.statusLabel.toLowerCase()}.`;
  return `${head}: ${row.statusLabel.toLowerCase()}, holds until ${row.validUntil}, fixed by ${row.how}.`;
}
