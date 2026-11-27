export interface PrintedDate {
  y: number;
  m: number;
  d: number | null;
}

export type Parsed =
  | { kind: "date"; date: PrintedDate }
  | { kind: "ambiguous"; reason: string }
  | { kind: "none"; reason: string };

export interface ParseOptions {
  /** Set only where the item class rule defines numeric day and month order. */
  dayFirst?: boolean;
}

const MONTHS: Record<string, number> = {
  JAN: 1, JANUARY: 1, FEB: 2, FEBRUARY: 2, MAR: 3, MARCH: 3, APR: 4, APRIL: 4, MAY: 5,
  JUN: 6, JUNE: 6, JUL: 7, JULY: 7, AUG: 8, AUGUST: 8, SEP: 9, SEPT: 9, SEPTEMBER: 9,
  OCT: 10, OCTOBER: 10, NOV: 11, NOVEMBER: 11, DEC: 12, DECEMBER: 12,
};

const MONTH_NAME = Object.keys(MONTHS).sort((a, b) => b.length - a.length).join("|");

export function daysInMonth(y: number, m: number): number {
  if (m === 2) return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 29 : 28;
  return [4, 6, 9, 11].includes(m) ? 30 : 31;
}

function fullYear(text: string): number | null {
  if (text.length === 2) return 2000 + Number(text);
  const y = Number(text);
  return y >= 1990 && y <= 2099 ? y : null;
}

function make(yearText: string, m: number, d: number | null): PrintedDate | null {
  const y = fullYear(yearText);
  if (y === null || m < 1 || m > 12) return null;
  if (d !== null && (d < 1 || d > daysInMonth(y, m))) return null;
  return { y, m, d };
}

type Hit = PrintedDate | "ambiguous" | "invalid";
interface Pattern {
  re: RegExp;
  read: (g: string[], o: ParseOptions) => Hit;
}

const SEP = "[\\/.\\-]";

/** Ordered from most specific to least. Each match is removed before the next pattern runs. */
const PATTERNS: Pattern[] = [
  // 2027-03-15
  {
    re: new RegExp(`(?<!\\d)(\\d{4})(${SEP})(\\d{1,2})\\2(\\d{1,2})(?!\\d)`, "g"),
    read: (g) => make(g[1]!, Number(g[3]), Number(g[4])) ?? "invalid",
  },
  // 15 MAR 2027, 15-MAR-27
  {
    re: new RegExp(`(?<![\\dA-Z])(\\d{1,2})[ .\\/\\-]*(${MONTH_NAME})(?![A-Z])[ .,\\/\\-]*(\\d{4}|\\d{2})(?!\\d)`, "g"),
    read: (g) => make(g[3]!, MONTHS[g[2]!]!, Number(g[1])) ?? "invalid",
  },
  // MAR 15, 2027
  {
    re: new RegExp(`(?<![A-Z])(${MONTH_NAME})(?![A-Z])[ .\\/\\-]*(\\d{1,2})(?:, *| +)(\\d{4})(?!\\d)`, "g"),
    read: (g) => make(g[3]!, MONTHS[g[1]!]!, Number(g[2])) ?? "invalid",
  },
  // MAR 2027, MAR-27
  {
    re: new RegExp(`(?<![A-Z])(${MONTH_NAME})(?![A-Z])[ .,\\/\\-']*(\\d{4}|\\d{2})(?!\\d)`, "g"),
    read: (g) => make(g[2]!, MONTHS[g[1]!]!, null) ?? "invalid",
  },
  // 2027 MAR
  {
    re: new RegExp(`(?<!\\d)(\\d{4})[ .\\/\\-]*(${MONTH_NAME})(?![A-Z])`, "g"),
    read: (g) => make(g[1]!, MONTHS[g[2]!]!, null) ?? "invalid",
  },
  // 15/03/2027, 03/04/27
  {
    re: new RegExp(`(?<![\\d\\/.\\-])(\\d{1,2})(${SEP})(\\d{1,2})\\2(\\d{4}|\\d{2})(?![\\d\\/])`, "g"),
    read: (g, o) => {
      const a = Number(g[1]);
      const b = Number(g[3]);
      if (a > 12 && b <= 12) return make(g[4]!, b, a) ?? "invalid";
      if (b > 12 && a <= 12) return make(g[4]!, a, b) ?? "invalid";
      if (a <= 12 && b <= 12) {
        if (a === b) return make(g[4]!, a, b) ?? "invalid";
        if (o.dayFirst) return make(g[4]!, b, a) ?? "invalid";
        return "ambiguous";
      }
      return "invalid";
    },
  },
  // 2027-03, 2027.03
  {
    re: new RegExp(`(?<![\\d\\/.\\-])(\\d{4})${SEP}(\\d{1,2})(?![\\d\\/\\-])`, "g"),
    read: (g) => make(g[1]!, Number(g[2]), null) ?? "invalid",
  },
  // 03/2027, 03.27, 3-2027
  {
    re: new RegExp(`(?<![\\d\\/.\\-])(\\d{1,2}) ?${SEP} ?(\\d{4}|\\d{2})(?![\\d\\/\\-])`, "g"),
    read: (g) => make(g[2]!, Number(g[1]), null) ?? "invalid",
  },
  // 03 2027
  {
    re: /(?<![\d\/.\-])(\d{2}) (20\d{2})(?![\d\/\-])/g,
    read: (g) => make(g[2]!, Number(g[1]), null) ?? "invalid",
  },
];

/** Turns the verbatim label text into a month. Code does this; a model never does. */
export function parsePrinted(text: string, options: ParseOptions = {}): Parsed {
  let rest = text.toUpperCase().replace(/[‐-―−]/g, "-").replace(/\s+/g, " ").trim();
  if (!rest) return { kind: "none", reason: "empty" };
  const hits: Hit[] = [];
  for (const p of PATTERNS) {
    rest = rest.replace(p.re, (...args: unknown[]) => {
      // No named groups are used, so the last two arguments are the offset and the input.
      const groups = args.slice(0, -2) as string[];
      hits.push(p.read(groups, options));
      return " # ";
    });
  }
  if (hits.length === 0) return { kind: "none", reason: "no date pattern" };
  if (hits.includes("invalid")) return { kind: "none", reason: "not a calendar date" };
  if (hits.includes("ambiguous")) return { kind: "ambiguous", reason: "day and month order not printed" };
  const dates = hits as PrintedDate[];
  const first = dates[0]!;
  if (dates.some((x) => x.y !== first.y || x.m !== first.m || x.d !== first.d)) {
    return { kind: "ambiguous", reason: "more than one date in the line" };
  }
  return { kind: "date", date: first };
}

export function formatDate(d: PrintedDate): string {
  const mm = String(d.m).padStart(2, "0");
  return d.d === null ? `${d.y}-${mm}` : `${d.y}-${mm}-${String(d.d).padStart(2, "0")}`;
}

/** Days since 1970-01-01 by integer arithmetic only, so no time zone can move a date. */
export function dayNumber(y: number, m: number, d: number): number {
  const yy = m <= 2 ? y - 1 : y;
  const era = Math.floor(yy / 400);
  const yoe = yy - era * 400;
  const mp = (m + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + d - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

export function isoToDayNumber(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) throw new Error(`not an ISO date: ${iso}`);
  return dayNumber(Number(m[1]), Number(m[2]), Number(m[3]));
}

/** A month-only date holds until the last day of that month. */
export function validThroughDay(d: PrintedDate): number {
  return dayNumber(d.y, d.m, d.d ?? daysInMonth(d.y, d.m));
}

export function addMonths(d: PrintedDate, months: number): PrintedDate {
  const total = d.y * 12 + (d.m - 1) + months;
  const y = Math.floor(total / 12);
  const m = (total % 12) + 1;
  return { y, m, d: d.d === null ? null : Math.min(d.d, daysInMonth(y, m)) };
}
