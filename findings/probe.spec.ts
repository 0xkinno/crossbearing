/**
 * Stubbed runs of the registered questions. See QUESTIONS.md.
 * The cloud endpoint is intercepted and the on-device model is a stub, so these runs show what the
 * SDK's routing code does. They say nothing about what a model answers.
 */
import { chromium, firefox, expect, test, type Browser, type Page } from "@playwright/test";
import { build } from "esbuild";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const ORIGIN = "http://crossbearing.localhost";
const CLOUD = "**/firebasevertexai.googleapis.com/**";

interface Stub {
  availability: "available" | "downloadable" | "unavailable" | "absent" | "untouched";
  throwOnPrompt?: boolean;
}
type Cloud = "ok" | "down" | "hold" | 429 | 403;

const results: Record<string, unknown> = {};
let bundle = "";
let browser: Browser;

test.beforeAll(async () => {
  const out = await build({ entryPoints: [join(here, "harness.ts")], bundle: true, format: "iife", write: false });
  bundle = out.outputFiles[0]!.text;
  browser = await chromium.launch();
});

test.afterAll(async () => {
  const version = browser.version();
  await browser.close();
  mkdirSync(join(here, "results"), { recursive: true });
  writeFileSync(
    join(here, "results", "stubbed.json"),
    JSON.stringify({ kind: "stubbed", ranAt: new Date().toISOString(), browser: `Playwright Chromium ${version}`, firebase: "13.4.0", firebaseAi: "3.1.0", results }, null, 2) + "\n",
  );
});

async function open(from: Browser, stub: Stub, cloud: Cloud) {
  const context = await from.newContext();
  const page = await context.newPage();
  const sent: { url: string; bytes: number }[] = [];
  await context.route(`${ORIGIN}/**`, (route) =>
    route.request().url().endsWith("/h.js")
      ? route.fulfill({ contentType: "text/javascript", body: bundle })
      : route.fulfill({ contentType: "text/html", body: '<!doctype html><script src="/h.js"></script>' }),
  );
  await context.route(CLOUD, async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    sent.push({ url: route.request().url(), bytes: route.request().postData()?.length ?? 0 });
    if (cloud === "down") return route.abort("internetdisconnected");
    if (cloud === "hold") return;
    if (cloud === "ok") {
      return route.fulfill({ headers: cors, contentType: "application/json", body: JSON.stringify({ candidates: [{ content: { parts: [{ text: "yes" }] } }] }) });
    }
    return route.fulfill({ status: cloud, headers: cors, contentType: "application/json", body: JSON.stringify({ error: { message: "stubbed" } }) });
  });
  if (stub.availability !== "untouched") {
    await context.addInitScript((s: Stub) => {
      const g = globalThis as unknown as Record<string, unknown>;
      const log = { creates: 0, prompts: 0 };
      g.__device = log;
      if (s.availability === "absent") {
        delete g.LanguageModel;
        Object.defineProperty(g, "LanguageModel", { value: undefined, configurable: true });
        return;
      }
      Object.defineProperty(g, "LanguageModel", {
        configurable: true,
        value: {
          availability: async () => s.availability,
          create: async () => {
            log.creates++;
            return {
              prompt: async () => {
                log.prompts++;
                if (s.throwOnPrompt) throw new DOMException("input too large", "QuotaExceededError");
                return "yes";
              },
              destroy: () => undefined,
            };
          },
        },
      });
    }, stub);
  }
  await page.goto(`${ORIGIN}/`);
  return { page, sent, close: () => context.close() };
}

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };

async function run(id: string, stub: Stub, cloud: Cloud, options: Parameters<Window["ask"]>[0], from = browser) {
  const t = await open(from, stub, cloud);
  const answer = await t.page.evaluate((o) => window.ask(o), options);
  const device = await t.page.evaluate(() => (globalThis as unknown as { __device?: unknown }).__device ?? null);
  const record = { stub, cloud, options, answer, cloudRequests: t.sent.length, bytesSentToCloud: t.sent.reduce((n, s) => n + s.bytes, 0), device };
  results[id] = record;
  await t.close();
  return record;
}

const available: Stub = { availability: "available" };

test("Q1 prefer in cloud, network down", async () => {
  const r = await run("Q1", available, "down", { mode: "PREFER_IN_CLOUD" });
  expect(r.answer.source).toBe("on_device");
});

test("Q2 prefer in cloud, link held open, default timeout", async () => {
  const r = await run("Q2", available, "hold", { mode: "PREFER_IN_CLOUD" });
  expect(r.answer.ok).toBe(false);
  expect(r.answer.errorName).toBe("AbortError");
  expect(r.answer.ms).toBeGreaterThan(175_000);
});

test("Q3 prefer in cloud, link held open, 8 s timeout", async () => {
  const r = await run("Q3", available, "hold", { mode: "PREFER_IN_CLOUD", timeout: 8000 });
  expect(r.answer.errorName).toBe("AbortError");
});

test("Q4 prefer in cloud, 429", async () => {
  const r = await run("Q4", available, 429, { mode: "PREFER_IN_CLOUD" });
  expect(r.answer.source).toBe("on_device");
});

test("Q5 prefer in cloud, 403", async () => {
  const r = await run("Q5", available, 403, { mode: "PREFER_IN_CLOUD" });
  expect(r.answer.source).toBe("on_device");
});

test("Q6 prefer on device, webp", async () => {
  const r = await run("Q6", available, "ok", { mode: "PREFER_ON_DEVICE", image: "image/webp" });
  expect(r.answer.source).toBe("in_cloud");
});

test("Q7 prefer on device, model downloadable", async () => {
  const r = await run("Q7", { availability: "downloadable" }, "ok", { mode: "PREFER_ON_DEVICE" });
  expect(r.answer.source).toBe("in_cloud");
});

test("Q8 prefer on device, device throws mid call", async () => {
  const r = await run("Q8", { availability: "available", throwOnPrompt: true }, "ok", { mode: "PREFER_ON_DEVICE" });
  expect(r.answer.ok).toBe(false);
  expect(r.cloudRequests).toBe(0);
});

test("Q9 two device calls create two sessions", async () => {
  const t = await open(browser, available, "ok");
  await t.page.evaluate(() => window.ask({ mode: "ONLY_ON_DEVICE" }));
  await t.page.evaluate(() => window.ask({ mode: "ONLY_ON_DEVICE" }));
  const device = await t.page.evaluate(() => (globalThis as unknown as { __device: { creates: number } }).__device);
  results.Q9 = { stub: available, device, cloudRequests: t.sent.length };
  await t.close();
  expect(device.creates).toBe(2);
});

test("Q10 only on device, no LanguageModel global", async () => {
  const r = await run("Q10", { availability: "absent" }, "ok", { mode: "ONLY_ON_DEVICE", image: "image/jpeg" });
  expect(r.answer.source).toBe("in_cloud");
  expect(r.cloudRequests).toBe(1);
});

test("Q10 only on device, unmodified Firefox", async () => {
  const ff = await firefox.launch();
  const r = await run("Q10_firefox", { availability: "untouched" }, "ok", { mode: "ONLY_ON_DEVICE", image: "image/jpeg" }, ff);
  results.Q10_firefox = { ...r, browser: `Firefox ${ff.version()}` };
  await ff.close();
  expect(r.answer.source).toBe("in_cloud");
  expect(r.cloudRequests).toBe(1);
});

test("Q11 only on device, unavailable", async () => {
  const r = await run("Q11", { availability: "unavailable" }, "ok", { mode: "ONLY_ON_DEVICE" });
  expect(r.answer.ok).toBe(false);
  expect(r.cloudRequests).toBe(0);
});
