import { describe, expect, it } from "vitest";
import { decide, type Fix, type Reading } from "../src/fix.ts";
import { PROMPT_VERSION, readLabelPrompt, shortHash } from "../src/prompts.ts";
import { buildReport, plainSentence, type ReportItem } from "../src/report.ts";
import { ITEM_CLASSES, RULES } from "../src/rules.ts";
import { DATE_ROLES, DEVICE_CONSTRAINT, parseModelReading, READING_KEYS } from "../src/schema.ts";
import { BANNED_WORDS, houseStyle, sentenceKeepsFacts } from "../src/style.ts";

describe("rules are sourced or not shipped", () => {
  it("ships six classes", () => {
    expect(ITEM_CLASSES).toHaveLength(6);
  });

  it.each(ITEM_CLASSES)("%s has a source, a quote and a deficiency code", (id) => {
    const rule = RULES[id];
    expect(rule.source.url).toMatch(/^https:\/\//);
    expect(rule.source.quote.length).toBeGreaterThan(60);
    expect(rule.pscCode).toMatch(/^\d{5}$/);
    expect(rule.directRoles.length).toBeGreaterThan(0);
  });

  it.each(ITEM_CLASSES)("%s states no interval its quote does not", (id) => {
    const rule = RULES[id];
    if (!rule.fromLastService) return;
    expect(rule.fromLastService.months).toBe(12);
    expect(rule.source.quote).toMatch(/within 12 months|annual maintenance/i);
  });
});

describe("one reading shape, two encodings", () => {
  it("lists the same keys and roles", () => {
    expect(Object.keys(DEVICE_CONSTRAINT.properties)).toEqual([...READING_KEYS]);
    expect(DEVICE_CONSTRAINT.required).toEqual([...READING_KEYS]);
    expect(DEVICE_CONSTRAINT.properties.role.enum).toEqual([...DATE_ROLES]);
  });
});

describe("parseModelReading", () => {
  it("reads a good answer, even inside a code fence", () => {
    const raw = '```json\n{"printedText":" 03/2027 ","role":"expiry","itemGuess":"flare","readable":true}\n```';
    expect(parseModelReading(raw)).toEqual({ printedText: "03/2027", role: "expiry", itemGuess: "flare", readable: true });
  });
  it.each([
    "",
    "I think it says March",
    "{not json}",
    "[1]",
    '{"printedText": 3, "readable": true}',
    '{"printedText": "03/2027"}',
  ])("abstains on %j", (raw) => {
    expect(parseModelReading(raw).readable).toBe(false);
  });
  it("does not trust text from a model that says it cannot read", () => {
    expect(parseModelReading('{"printedText":"03/2027","role":"expiry","readable":false}').printedText).toBe("");
    expect(parseModelReading('{"printedText":"","role":"expiry","readable":true}').readable).toBe(false);
  });
  it("maps an invented role to unknown", () => {
    expect(parseModelReading('{"printedText":"03/2027","role":"best_before","readable":true}').role).toBe("unknown");
  });
});

describe("prompts", () => {
  it("stamps a stable version", () => {
    expect(PROMPT_VERSION).toMatch(/^[0-9a-f]{8}$/);
    expect(shortHash("")).toBe("811c9dc5");
    expect(shortHash("a")).toBe("e40c292c");
  });
  it("adds a hint only when given", () => {
    expect(readLabelPrompt()).not.toContain("officer");
    expect(readLabelPrompt("liferaft")).toContain("liferaft");
  });
});

describe("report", () => {
  const items: ReportItem[] = [
    { id: "a", tag: "LR-1", itemClass: "liferaft", deck: "Boat deck", location: "port" },
    { id: "b", tag: "FL-1", itemClass: "pyrotechnic", deck: "Bridge", location: "locker" },
    { id: "c", tag: "FE-1", itemClass: "extinguisher", deck: "Bridge", location: "door" },
    { id: "d", tag: "LT-1", itemClass: "light", deck: "Bridge", location: "wing" },
  ];
  const r = (bearing: "device" | "cloud" | "officer", printedText: string): Reading => ({
    id: bearing,
    bearing,
    source: bearing === "device" ? "on_device" : bearing === "cloud" ? "in_cloud" : "officer",
    printedText,
    role: "expiry",
    abstained: false,
  });
  const fix = (id: keyof typeof RULES, rs: Reading[]): Fix =>
    decide({ readings: rs, rule: RULES[id], eta: "2026-11-29", today: "2026-11-27", marginDays: 30 });
  const model = buildReport(
    { name: "MV Example", etaPort: "Rotterdam", eta: "2026-11-29" },
    items,
    {
      a: fix("liferaft", [r("device", "06/2027"), r("cloud", "06/2027")]),
      b: fix("pyrotechnic", [r("device", "01/2026"), r("cloud", "01/2026")]),
      c: fix("extinguisher", [r("officer", "11/2026")]),
    },
    "2026-11-27",
    "J. Mercado",
  );

  it("derives every count from the fixes", () => {
    expect(model.counts).toEqual({ total: 4, ready: 1, open: 3, twoBearings: 2, officer: 1, rectified: 0, expired: 1, lapsing: 1 });
  });
  it("groups by deck and sorts by tag", () => {
    expect(model.decks.map((d) => d.name)).toEqual(["Boat deck", "Bridge"]);
    expect(model.decks[1]!.rows.map((x) => x.tag)).toEqual(["FE-1", "FL-1", "LT-1"]);
  });
  it("writes a plain sentence for open and fixed rows", () => {
    const rows = model.decks.flatMap((d) => d.rows);
    expect(plainSentence(rows.find((x) => x.tag === "LT-1")!)).toBe("LT-1, Lifebuoy or lifejacket light, wing: no bearing taken.");
    expect(plainSentence(rows.find((x) => x.tag === "LR-1")!)).toContain("holds until 2027-06, fixed by two bearings");
  });
  it("labels a rectified row", () => {
    const rectified = { ...fix("liferaft", [r("device", "06/2027"), r("cloud", "06/2027")]), status: "RECTIFIED" as const };
    const m = buildReport(model.ship, [items[0]!], { a: rectified }, "2026-11-27", "J");
    expect(m.decks[0]!.rows[0]!.how).toBe("replaced and re-read");
    expect(m.counts.rectified).toBe(1);
  });
});

describe("house style", () => {
  it("strips emoji, dashes and banned words", () => {
    const out = houseStyle("A seamless check ✅ — done 2026–2027 and guaranteed .");
    expect(out).toBe("A check, done 2026 to 2027 and.");
    for (const w of BANNED_WORDS) expect(houseStyle(`x ${w} y`)).toBe("x y");
  });
  it("rejects a sentence that invents a number", () => {
    expect(sentenceKeepsFacts("Flare FL-1 holds until 2027-03.", "FL-1 2027-03")).toBe(true);
    expect(sentenceKeepsFacts("Flare FL-1 holds until 2029-03.", "FL-1 2027-03")).toBe(false);
    expect(sentenceKeepsFacts("", "x")).toBe(false);
    expect(sentenceKeepsFacts("x".repeat(300), "x")).toBe(false);
    expect(sentenceKeepsFacts("No numbers here.", "none")).toBe(true);
  });
});
