import { addMonths, formatDate, isoToDayNumber, parsePrinted, validThroughDay, type PrintedDate } from "./dates.ts";
import type { ItemRule } from "./rules.ts";
import type { DateRole } from "./schema.ts";

export type Bearing = "device" | "cloud" | "officer";
export type InferenceOrigin = "on_device" | "in_cloud" | "officer";

export interface Reading {
  id: string;
  bearing: Bearing;
  source: InferenceOrigin;
  printedText: string;
  role: DateRole;
  abstained: boolean;
}

export type Status =
  | "FIX"
  | "FIX_EXPIRES_BEFORE_ARRIVAL"
  | "FIX_EXPIRED"
  | "COCKED_HAT"
  | "ONE_BEARING"
  | "NO_DATE"
  | "CONFIRMED_BY_OFFICER"
  | "RECTIFIED";

export type Currency = "in_date" | "lapses_before_arrival" | "expired";

export interface BearingView {
  printedText: string;
  role: DateRole;
  parsed: PrintedDate | null;
  note: string;
}

export interface Fix {
  status: Status;
  reason: string;
  ruleId: string;
  /** Present only when a date may be acted on. */
  date: PrintedDate | null;
  validUntil: PrintedDate | null;
  currency: Currency | null;
  via: Bearing | "both" | null;
  device: BearingView | null;
  cloud: BearingView | null;
  readingIds: string[];
}

export interface DecideInput {
  readings: Reading[];
  rule: ItemRule;
  /** ISO dates. Passed in so that a decision never depends on the clock that runs it. */
  eta: string;
  today: string;
  marginDays: number;
}

function view(r: Reading | undefined, rule: ItemRule): BearingView | null {
  if (!r) return null;
  const base = { printedText: r.printedText, role: r.role };
  if (r.abstained || !r.printedText) return { ...base, parsed: null, note: "abstained" };
  const p = parsePrinted(r.printedText, { dayFirst: rule.dayFirst });
  if (p.kind !== "date") return { ...base, parsed: null, note: p.reason };
  return { ...base, parsed: p.date, note: "" };
}

/** The date the item holds until under the class rule, or null when the rule cannot say. */
export function holdsUntil(date: PrintedDate, role: DateRole, rule: ItemRule): PrintedDate | null {
  if (rule.directRoles.includes(role)) return date;
  if (role === "last_service" && rule.fromLastService) return addMonths(date, rule.fromLastService.months);
  return null;
}

export function currencyOf(validUntil: PrintedDate, eta: string, today: string, marginDays: number): Currency {
  const until = validThroughDay(validUntil);
  if (until < isoToDayNumber(today)) return "expired";
  if (until < isoToDayNumber(eta) + marginDays) return "lapses_before_arrival";
  return "in_date";
}

const STATUS_BY_CURRENCY: Record<Currency, Status> = {
  in_date: "FIX",
  lapses_before_arrival: "FIX_EXPIRES_BEFORE_ARRIVAL",
  expired: "FIX_EXPIRED",
};

function latest(readings: Reading[], bearing: Bearing): Reading | undefined {
  for (let i = readings.length - 1; i >= 0; i--) if (readings[i]!.bearing === bearing) return readings[i];
  return undefined;
}

export function decide({ readings, rule, eta, today, marginDays }: DecideInput): Fix {
  const dev = latest(readings, "device");
  const cld = latest(readings, "cloud");
  const officer = latest(readings, "officer");
  // A reading filed as one bearing but answered elsewhere does not count as that bearing.
  const device = dev && dev.source === "on_device" ? dev : undefined;
  const cloud = cld && cld.source === "in_cloud" ? cld : undefined;
  const dv = view(device, rule);
  const cv = view(cloud, rule);
  const base = {
    ruleId: rule.id,
    device: dv,
    cloud: cv,
    readingIds: [device?.id, cloud?.id, officer?.id].filter((x): x is string => Boolean(x)),
  };
  const open = (status: Status, reason: string, via: Fix["via"] = null): Fix => ({
    ...base,
    status,
    reason,
    via,
    date: null,
    validUntil: null,
    currency: null,
  });

  if (officer) {
    const ov = view(officer, rule);
    const until = ov?.parsed ? holdsUntil(ov.parsed, officer.role, rule) : null;
    if (ov?.parsed && until) {
      return {
        ...base,
        status: "CONFIRMED_BY_OFFICER",
        reason: `Officer confirmed ${formatDate(ov.parsed)}`,
        via: "officer",
        date: ov.parsed,
        validUntil: until,
        currency: currencyOf(until, eta, today, marginDays),
      };
    }
  }

  if (!dv && !cv) return open("ONE_BEARING", "No bearing taken yet");
  if (!dv || !cv) {
    const only = (dv ?? cv)!;
    const via: Bearing = dv ? "device" : "cloud";
    if (!only.parsed) return open("NO_DATE", `No readable date: ${only.note}`, via);
    return open("ONE_BEARING", "One bearing only. Confirm by eye or wait for the second.", via);
  }
  const dp = dv.parsed;
  const cp = cv.parsed;
  // Abstention is never agreement.
  if (!dp && !cp) return open("NO_DATE", "Neither bearing found a readable date");
  if (!dp || !cp) return open("NO_DATE", `The ${dp ? "cloud" : "device"} bearing found no readable date`);
  if (dp.y !== cp.y || dp.m !== cp.m) return open("COCKED_HAT", "The bearings read different months");
  if (dp.d !== null && cp.d !== null && dp.d !== cp.d) return open("COCKED_HAT", "The bearings read different days");
  if (dv.role !== cv.role) return open("COCKED_HAT", "The bearings disagree on what the date means");
  const date: PrintedDate = { y: dp.y, m: dp.m, d: dp.d ?? cp.d };
  const until = holdsUntil(date, dv.role, rule);
  if (!until) {
    return open("NO_DATE", "Both read a date, but the label does not say it is an expiry or service date", "both");
  }
  const currency = currencyOf(until, eta, today, marginDays);
  return {
    ...base,
    status: STATUS_BY_CURRENCY[currency],
    reason: "Both bearings cross",
    via: "both",
    date,
    validUntil: until,
    currency,
  };
}

/** True when the officer has to do something. Valid fixes never interrupt. */
export function needsOfficer(fix: Fix): boolean {
  if (fix.status === "COCKED_HAT" || fix.status === "NO_DATE") return true;
  if (fix.status === "FIX_EXPIRED" || fix.status === "FIX_EXPIRES_BEFORE_ARRIVAL") return true;
  if (fix.status === "CONFIRMED_BY_OFFICER") return fix.currency !== "in_date";
  return false;
}

export function isReady(fix: Fix): boolean {
  if (fix.status === "FIX" || fix.status === "RECTIFIED") return true;
  return fix.status === "CONFIRMED_BY_OFFICER" && fix.currency === "in_date";
}

/** A replacement counts only when the new item's own fix is in date. */
export function rectify(replacement: Fix): Fix {
  if (!isReady(replacement)) return replacement;
  return { ...replacement, status: "RECTIFIED", reason: "Replaced from spares, new date fixed" };
}

export const STATUS_LABEL: Record<Status, string> = {
  FIX: "Fix",
  FIX_EXPIRES_BEFORE_ARRIVAL: "Lapses before arrival",
  FIX_EXPIRED: "Expired",
  COCKED_HAT: "Cocked hat: look again",
  ONE_BEARING: "One bearing: confirm by eye",
  NO_DATE: "Not readable: look again",
  CONFIRMED_BY_OFFICER: "Confirmed by officer",
  RECTIFIED: "Rectified",
};
