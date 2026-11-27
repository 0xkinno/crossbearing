import { describe, expect, it } from "vitest";
import vectors from "../../spec/vectors/dates.json";
import { addMonths, dayNumber, daysInMonth, formatDate, isoToDayNumber, parsePrinted, validThroughDay } from "../src/dates.ts";

describe("parsePrinted against the shared vectors", () => {
  it("has at least sixty vectors", () => {
    expect(vectors.length).toBeGreaterThanOrEqual(60);
  });

  it.each(vectors)("$in", (v) => {
    const got = parsePrinted(v.in, { dayFirst: v.dayFirst });
    expect(got.kind).toBe(v.kind);
    if (got.kind === "date") expect(got.date).toEqual({ y: v.y, m: v.m, d: v.d });
  });
});

describe("integer date arithmetic", () => {
  it("counts days from the epoch", () => {
    expect(dayNumber(1970, 1, 1)).toBe(0);
    expect(dayNumber(2000, 3, 1)).toBe(11017);
    expect(isoToDayNumber("2026-11-27")).toBe(dayNumber(2026, 11, 27));
    expect(() => isoToDayNumber("27/11/2026")).toThrow();
  });
  it("knows month lengths", () => {
    expect(daysInMonth(2000, 2)).toBe(29);
    expect(daysInMonth(2100, 2)).toBe(28);
    expect(daysInMonth(2028, 2)).toBe(29);
    expect(daysInMonth(2027, 11)).toBe(30);
  });
  it("holds a month-only date to its last day", () => {
    expect(validThroughDay({ y: 2026, m: 11, d: null })).toBe(dayNumber(2026, 11, 30));
    expect(validThroughDay({ y: 2026, m: 11, d: 3 })).toBe(dayNumber(2026, 11, 3));
  });
  it("adds months across years and clamps the day", () => {
    expect(addMonths({ y: 2026, m: 5, d: null }, 12)).toEqual({ y: 2027, m: 5, d: null });
    expect(addMonths({ y: 2028, m: 2, d: 29 }, 12)).toEqual({ y: 2029, m: 2, d: 28 });
    expect(addMonths({ y: 2026, m: 12, d: null }, 1)).toEqual({ y: 2027, m: 1, d: null });
  });
  it("formats", () => {
    expect(formatDate({ y: 2027, m: 3, d: null })).toBe("2027-03");
    expect(formatDate({ y: 2027, m: 3, d: 5 })).toBe("2027-03-05");
  });
});
