import { describe, expect, it } from "vitest";
import { actedOn, alone, appOutcomes, cost, crossScore, judge, split, type RunRow, type Truth } from "../score.ts";

const truth = (id: string, m: number, readable = true): Truth => ({
  id, file: `${id}.jpg`, sha256: id, itemClass: "pyrotechnic", printedText: "", role: "expiry", y: readable ? 2028 : null, m: readable ? m : null, readable, reviewedAt: "test",
});
const row = (id: string, configuration: RunRow["configuration"], printedText: string, ms = 100): RunRow => ({
  id, configuration, reading: { printedText, role: "expiry", readable: printedText !== "" }, ms, bytesSent: configuration.startsWith("cloud") ? 10 : 0, tokens: null,
});

describe("scoring both directions", () => {
  const truths = [truth("a", 3), truth("b", 3), truth("c", 3), truth("d", 3), truth("e", 3), truth("f", 3, false)];
  const pair = (id: string, d: string, c: string) => [row(id, "nano-crossbearing", d), row(id, "cloud-crossbearing", c)];
  const rows = [
    ...pair("a", "03/2028", "MAR 2028"), // fix, correct
    ...pair("b", "04/2028", "04/2028"), // silent error
    ...pair("c", "05/2028", "03/2028"), // caught
    ...pair("d", "03/2028", "06/2028"), // caught, and a false dispute for the device
    ...pair("e", "03/2028", ""), // one abstains
    ...pair("f", "03/2028", ""), // a date read from an unreadable photo
  ];
  const s = crossScore(truths, rows, "nano-crossbearing", "cloud-crossbearing");

  it("counts single bearing errors", () => {
    expect(s.single).toEqual({ wrongUnflagged: 3, abstained: 0, correct: 3 });
  });
  it("counts cross bearing outcomes", () => {
    expect(s.cross).toEqual({ silentErrors: 1, caught: 2, falseDisputes: 1, noDate: 2, fixes: 2 });
    expect(s.detail.map((d) => `${d.id} ${d.kind}`)).toEqual(["b silent error", "c caught", "d caught"]);
  });
  it("treats a missing row as an abstention", () => {
    expect(judge(undefined, truths[0]!)).toBe("abstained");
  });
  it("summarises cost", () => {
    const c = cost(rows).find((x) => x.configuration === "cloud-crossbearing")!;
    expect(c).toMatchObject({ calls: 6, bytesSent: 60, medianMs: 100, p90Ms: 100 });
  });
  it("splits one third for development, by hash", () => {
    const parts = split(truths);
    expect(parts.dev.map((t) => t.id)).toEqual(["a", "b"]);
    expect(parts.heldout).toHaveLength(4);
  });
  it("counts an abstention as right only where no month can be known", () => {
    const a = alone(truths, rows, "cloud-crossbearing");
    expect(a).toMatchObject({ correct: 2, wrong: 2, missed: 1, rightlyAbstained: 1, failedCalls: 0 });
    const b = alone([truth("z", 1, false)], [row("z", "cloud-plain", "")], "cloud-plain");
    expect(b).toMatchObject({ rightlyAbstained: 1, wrong: 0, missed: 0 });
    expect(alone([truth("q", 1)], [], "cloud-plain")).toMatchObject({ missed: 1, failedCalls: 1 });
  });
});

describe("two bearings through the decision the app runs", () => {
  const truths = ["right", "month", "meaning", "silent"].map((id) => ({ ...truth(id, 3), itemClass: "pyrotechnic" }));
  const pair = (id: string, d: string, c: string, role: Truth["role"] = "expiry"): RunRow[] => [
    { ...row(id, "nano-crossbearing", d), reading: { printedText: d, role, readable: true } },
    row(id, "cloud-crossbearing", c),
  ];
  const rows = [...pair("right", "03/2028", "MAR 2028"), ...pair("month", "05/2028", "03/2028"), ...pair("meaning", "03/2028", "03/2028", "last_service"), ...pair("silent", "04/2028", "04/2028")];

  it("separates fixes, wrong fixes and both kinds of dispute", () => {
    expect(appOutcomes(truths, rows, "2026-11-28")).toMatchObject({ fixes: 2, fixesCorrect: 1, wrongFixes: 1, monthDisputes: 1, meaningDisputes: 1, noDate: 0 });
  });
  it("counts what one reading alone would act on", () => {
    expect(actedOn(truths, rows, "nano-crossbearing")).toEqual({ usable: 4, wrongMonth: 2, wrongMeaning: 1, sentBack: 0 });
  });
});
