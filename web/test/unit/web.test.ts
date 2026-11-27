import { afterEach, describe, expect, it, vi } from "vitest";
import { deviceState, DeviceUnavailable, base64Bytes, isTimeout, takeCloudBearing, takeDeviceBearing, CLOUD_SCHEMA } from "../../src/ai/bearings.ts";
import { sizing, sha256Hex, toBase64 } from "../../src/ai/jpeg.ts";
import { applySabotage, awaitingCloud, currentReadings, fixFor, formatBytes, hoursToPilot, parseSabotage, todayIso } from "../../src/lib/model.ts";
import { sampleVoyage } from "../../src/demo/sample.ts";
import { DATE_ROLES, needsOfficer, READING_KEYS } from "@crossbearing/core";

const model = (source: "on_device" | "in_cloud", text = '{"printedText":"08/2028","role":"expiry","readable":true}') => ({
  generateContent: vi.fn(async () => ({ response: { text: () => text, inferenceSource: source, usageMetadata: undefined } })),
});

afterEach(() => vi.unstubAllGlobals());

describe("the device bearing never reaches the SDK without a ready model", () => {
  it.each(["absent", "unavailable", "downloadable", "downloading"])("state %s builds no model", async (state) => {
    vi.stubGlobal("LanguageModel", state === "absent" ? undefined : { availability: async () => state });
    const build = vi.fn(() => model("in_cloud") as never);
    await expect(takeDeviceBearing(build, "AAAA")).rejects.toBeInstanceOf(DeviceUnavailable);
    expect(build).not.toHaveBeenCalled();
  });

  it("reads when available and reports no bytes sent", async () => {
    vi.stubGlobal("LanguageModel", { availability: async () => "available" });
    const r = await takeDeviceBearing(() => model("on_device") as never, "AAAA");
    expect(r).toMatchObject({ source: "on_device", bytesSent: 0 });
    expect(r.reading.printedText).toBe("08/2028");
  });

  it("discards an answer that came from elsewhere", async () => {
    vi.stubGlobal("LanguageModel", { availability: async () => "available" });
    await expect(takeDeviceBearing(() => model("in_cloud") as never, "AAAA")).rejects.toThrow("discarded");
  });

  it("treats a failing availability call as unavailable", async () => {
    vi.stubGlobal("LanguageModel", { availability: async () => Promise.reject(new Error("x")) });
    expect(await deviceState()).toBe("unavailable");
  });
});

describe("the cloud bearing", () => {
  it("sends a JPEG with a timeout and counts the bytes", async () => {
    const m = model("in_cloud");
    const r = await takeCloudBearing(() => m as never, "QUJD", 9000);
    expect(r.bytesSent).toBe(3);
    const [request, options] = m.generateContent.mock.calls[0] as unknown as [unknown[], { timeout: number }];
    expect(JSON.stringify(request)).toContain("image/jpeg");
    expect(options.timeout).toBe(9000);
  });
  it("discards an answer from the device", async () => {
    await expect(takeCloudBearing(() => model("on_device") as never, "QUJD", 1)).rejects.toThrow("discarded");
  });
  it("lists the same fields as the device encoding", () => {
    const json = JSON.parse(JSON.stringify(CLOUD_SCHEMA));
    expect(Object.keys(json.properties)).toEqual([...READING_KEYS]);
    expect(json.properties.role.enum).toEqual([...DATE_ROLES]);
  });
  it("knows a timeout", () => {
    expect(isTimeout(new DOMException("Timeout has expired.", "AbortError"))).toBe(true);
    expect(isTimeout(new Error("x"))).toBe(false);
    expect(base64Bytes("QUI=")).toBe(2);
  });
});

describe("photo sizing", () => {
  it("limits the long edge and keeps the crop inside the picture", () => {
    expect(sizing(4000, 3000)).toMatchObject({ dw: 1280, dh: 960 });
    expect(sizing(800, 600)).toMatchObject({ dw: 800, dh: 600 });
    expect(sizing(1000, 1000, { x: 0.5, y: 0.5, w: 2, h: 2 })).toMatchObject({ sx: 500, sw: 500, sh: 500 });
  });
  it("hashes and encodes", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    expect(toBase64(new TextEncoder().encode("abc"))).toBe("YWJj");
  });
});

describe("the voyage record", () => {
  const now = Date.parse("2026-11-27T12:00:00");
  const v = sampleVoyage(now);
  const fixes = v.items.map((i) => fixFor(i, v.readings, v.ship.eta, todayIso(new Date(now)), 30));

  it("holds eighteen items with two disputes, one expired flare and one lapsing liferaft", () => {
    expect(v.items).toHaveLength(18);
    expect(fixes.filter((f) => f.status === "COCKED_HAT")).toHaveLength(2);
    expect(fixes.filter((f) => f.status === "FIX_EXPIRED")).toHaveLength(1);
    expect(fixes.filter((f) => f.status === "FIX_EXPIRES_BEFORE_ARRIVAL")).toHaveLength(1);
    expect(fixes.filter(needsOfficer).length).toBeLessThan(8);
    expect(awaitingCloud(v)).toHaveLength(2);
  });

  it("ignores readings of an older photo or a replaced item", () => {
    const item = v.items[0]!;
    expect(currentReadings(item, v.readings)).toHaveLength(2);
    expect(currentReadings({ ...item, generation: 1 }, v.readings)).toHaveLength(0);
    expect(currentReadings({ ...item, photoSha: "other" }, v.readings)).toHaveLength(0);
    expect(currentReadings({ ...item, photoSha: null }, v.readings)).toHaveLength(0);
  });

  it("a shifted month is caught on every agreeing item, and two matching errors are not", () => {
    v.items.forEach((item, n) => {
      if (fixes[n]!.via !== "both" || !fixes[n]!.date) return;
      expect(fixFor(item, v.readings, v.ship.eta, "2026-11-27", 30, "device-month").status).toBe("COCKED_HAT");
      const same = fixFor(item, v.readings, v.ship.eta, "2026-11-27", 30, "both-same");
      expect(same.status).not.toBe("COCKED_HAT");
    });
    expect(applySabotage(v.readings, null)).toBe(v.readings);
    expect(parseSabotage("?sabotage=both-same")).toBe("both-same");
    expect(parseSabotage("?sabotage=nonsense")).toBeNull();
  });

  it("counts down to the pilot and formats sizes", () => {
    expect(hoursToPilot(v.ship, now).hours).toBeGreaterThanOrEqual(39);
    expect(hoursToPilot(v.ship, now + 1e12)).toEqual({ hours: 0, minutes: 0 });
    expect([formatBytes(5), formatBytes(2048), formatBytes(3_250_586)]).toEqual(["5 B", "2 KB", "3.1 MB"]);
  });
});
