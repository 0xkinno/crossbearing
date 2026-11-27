import { describe, expect, it } from "vitest";
import spec from "../../spec/vectors/fix.json";
import { formatDate } from "../src/dates.ts";
import { decide, isReady, needsOfficer, rectify, STATUS_LABEL, type Bearing, type Reading } from "../src/fix.ts";
import { RULES, type ItemClass } from "../src/rules.ts";
import type { DateRole } from "../src/schema.ts";

type Case = (typeof spec.cases)[number] & Partial<Record<Bearing, string[]>>;

function readings(c: Case): Reading[] {
  return (["device", "cloud", "officer"] as const).flatMap((bearing) => {
    const r = c[bearing];
    if (!r) return [];
    const [printedText, role, source] = r;
    const fallback = bearing === "device" ? "on_device" : bearing === "cloud" ? "in_cloud" : "officer";
    return [{
      id: `${bearing}-1`,
      bearing,
      source: (source ?? fallback) as Reading["source"],
      printedText: printedText!,
      role: role as DateRole,
      abstained: printedText === "",
    }];
  });
}

const run = (c: Case) =>
  decide({
    readings: readings(c),
    rule: RULES[c.class as ItemClass],
    eta: spec.eta,
    today: spec.today,
    marginDays: spec.marginDays,
  });

describe("decide against the shared vectors", () => {
  it.each(spec.cases as Case[])("$name", (c) => {
    const fix = run(c);
    expect(fix.status).toBe(c.status);
    const until = (c as { validUntil?: string }).validUntil;
    if (until) expect(formatDate(fix.validUntil!)).toBe(until);
    else expect(fix.validUntil).toBeNull();
  });
});

describe("the guarantee", () => {
  const cases = spec.cases as Case[];

  it("never releases a date that only one model read", () => {
    for (const c of cases) {
      const fix = run(c);
      if (fix.date) expect(fix.via === "both" || fix.via === "officer").toBe(true);
    }
  });

  it("no device bearing yields ONE_BEARING", () => {
    const c = cases.find((x) => x.name === "cloud only")!;
    const fix = run(c);
    expect(fix.status).toBe("ONE_BEARING");
    expect(fix.date).toBeNull();
    expect(fix.via).toBe("cloud");
  });

  it("uses the latest reading of each bearing", () => {
    const base = cases.find((x) => x.name === "months differ")!;
    const rs = readings(base);
    rs.push({ id: "device-2", bearing: "device", source: "on_device", printedText: "08/2027", role: "expiry", abstained: false });
    const fix = decide({ readings: rs, rule: RULES.pyrotechnic, eta: spec.eta, today: spec.today, marginDays: 30 });
    expect(fix.status).toBe("FIX");
    expect(fix.readingIds).toEqual(["device-2", "cloud-1"]);
  });

  it("interrupts only for disputes, unreadable labels and dates that are not good", () => {
    for (const c of cases) {
      const fix = run(c);
      if (fix.status === "FIX") expect(needsOfficer(fix)).toBe(false);
      if (fix.status === "COCKED_HAT" || fix.status === "NO_DATE") expect(needsOfficer(fix)).toBe(true);
    }
    const expired = run(cases.find((x) => x.name === "both agree, expired")!);
    expect(needsOfficer(expired)).toBe(true);
    expect(isReady(expired)).toBe(false);
    const confirmed = run(cases.find((x) => x.name === "officer resolves a dispute")!);
    expect(needsOfficer(confirmed)).toBe(false);
    expect(isReady(confirmed)).toBe(true);
    expect(needsOfficer({ ...confirmed, currency: "expired" })).toBe(true);
    expect(needsOfficer(run(cases.find((x) => x.name === "no readings")!))).toBe(false);
  });

  it("marks a replacement as rectified only when its own date is good", () => {
    const good = run(cases.find((x) => x.name === "both agree, in date")!);
    const bad = run(cases.find((x) => x.name === "both agree, expired")!);
    expect(rectify(good).status).toBe("RECTIFIED");
    expect(rectify(bad).status).toBe("FIX_EXPIRED");
    expect(isReady(rectify(good))).toBe(true);
  });

  it("labels every status", () => {
    for (const c of cases) expect(STATUS_LABEL[run(c).status]).toBeTruthy();
  });
});
