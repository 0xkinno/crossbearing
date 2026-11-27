/**
 * The human loop in a real browser. The on-device model is a stub and every Google request is
 * intercepted, so these prove the app's behaviour, never what a model reads.
 */
import { expect, test, type BrowserContext, type Page } from "@playwright/test";

const CLOUD = "**/firebasevertexai.googleapis.com/**";
const STUB = "http://localhost:4174";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "POST, OPTIONS" };

const answer = (printedText: string, role = "expiry") => JSON.stringify({ printedText, role, itemGuess: "flare", readable: printedText !== "" });

async function stubDevice(context: BrowserContext, text: string) {
  await context.addInitScript((reply) => {
    Object.defineProperty(globalThis, "LanguageModel", {
      configurable: true,
      value: { availability: async () => "available", create: async () => ({ prompt: async () => reply, destroy: () => undefined }) },
    });
  }, answer(text));
}

async function noDevice(context: BrowserContext) {
  await context.addInitScript(() => Object.defineProperty(globalThis, "LanguageModel", { configurable: true, value: undefined }));
}

/** Intercepts everything that would leave for Google and records the model requests. */
async function stubCloud(context: BrowserContext, text: string, mode: { hold?: boolean } = {}) {
  const sent: string[] = [];
  await context.route(/googleapis\.com/, (route) => route.abort());
  await context.route(CLOUD, async (route) => {
    if (route.request().method() === "OPTIONS") return route.fulfill({ status: 204, headers: cors });
    sent.push(route.request().postData() ?? "");
    if (mode.hold) return;
    await route.fulfill({ headers: cors, contentType: "application/json", body: JSON.stringify({ candidates: [{ content: { parts: [{ text: answer(text) }] } }] }) });
  });
  return sent;
}

async function ownVoyage(page: Page, base: string) {
  await page.goto(`${base}/proof`);
  await page.evaluate(async () => {
    const eta = new Date(Date.now() + 2 * 86_400_000).toISOString().slice(0, 10);
    const voyage = {
      ship: { id: "local", name: "MV Test", etaPort: "Rotterdam", eta, etaTime: "08:00" },
      items: [{ id: "i-1", tag: "FL-9", itemClass: "pyrotechnic", deck: "Bridge", location: "Locker", photoSha: null, generation: 0, createdAt: 1 }],
      readings: [],
      ledger: [],
    };
    await new Promise<void>((resolve, reject) => {
      const open = indexedDB.open("keyval-store");
      open.onupgradeneeded = () => open.result.createObjectStore("keyval");
      open.onsuccess = () => {
        const tx = open.result.transaction("keyval", "readwrite");
        tx.objectStore("keyval").put(voyage, "voyage:own");
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      };
      open.onerror = () => reject(open.error);
    });
    localStorage.setItem("crossbearing.source", "own");
  });
}

async function photographItem(page: Page) {
  const png = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 400;
    c.height = 240;
    const g = c.getContext("2d")!;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 400, 240);
    g.fillStyle = "#000";
    g.font = "48px monospace";
    g.fillText("EXP 08/2028", 40, 130);
    return c.toDataURL("image/png").split(",")[1]!;
  });
  await page.locator('input[type="file"]').setInputFiles({ name: "label.png", mimeType: "image/png", buffer: Buffer.from(png, "base64") });
  await page.getByRole("button", { name: "Read this label" }).click();
}

test("reads with no network, then fixes by itself when the signal returns", async ({ page, context }) => {
  await stubDevice(context, "08/2028");
  const sent = await stubCloud(context, "AUG 2028");
  await ownVoyage(page, STUB);
  await page.goto(`${STUB}/item/i-1`);
  await expect(page.locator('input[type="file"]')).toBeAttached();
  await context.setOffline(true);
  await photographItem(page);
  await expect(page.locator('[data-bearing="device"] .verbatim')).toHaveText("08/2028");
  await expect(page.locator('.decision [data-status="ONE_BEARING"]')).toBeVisible();
  expect(sent).toHaveLength(0);

  // Nobody touches the app from here.
  await context.setOffline(false);
  await expect(page.locator('.decision [data-status="FIX"]')).toBeVisible({ timeout: 20_000 });
  expect(sent).toHaveLength(1);
  expect(sent[0]).toContain("image/jpeg");
  await page.locator(".navlinks").getByRole("link", { name: "Ledger" }).click();
  await expect(page.locator('tr[data-source="on_device"]')).toHaveCount(1);
  await expect(page.locator('tr[data-source="in_cloud"]')).toHaveCount(1);
});

test("a browser with no on-device model sends nothing for the first bearing", async ({ page, context }) => {
  await noDevice(context);
  const sent = await stubCloud(context, "08/2028");
  await ownVoyage(page, STUB);
  await page.addInitScript(() => localStorage.setItem("crossbearing.settings", JSON.stringify({ hold: true })));
  await page.goto(`${STUB}/item/i-1`);
  await photographItem(page);
  await expect(page.getByRole("alert")).toContainText("The photo was not sent anywhere");
  await page.waitForTimeout(1500);
  expect(sent).toHaveLength(0);
});

test("a slow link times out, keeps the label queued and says so", async ({ page, context }) => {
  test.setTimeout(60_000);
  await stubDevice(context, "08/2028");
  await stubCloud(context, "08/2028", { hold: true });
  await ownVoyage(page, STUB);
  await page.goto(`${STUB}/item/i-1`);
  await photographItem(page);
  await page.locator(".navlinks").getByRole("link", { name: "Voyage" }).click();
  await expect(page.locator(".queue")).toContainText("Timed out after 12000 ms, will retry", { timeout: 30_000 });
  await expect(page.locator(".queue")).toContainText("1 label waiting");
});

test("a cocked hat is resolved by the officer, then an expired item is replaced and rectified", async ({ page, context }) => {
  await stubDevice(context, "08/2028");
  await stubCloud(context, "03/2028");
  await ownVoyage(page, STUB);
  await page.goto(`${STUB}/item/i-1`);
  await photographItem(page);
  await expect(page.locator('.decision [data-status="COCKED_HAT"]')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator(".diff")).toBeVisible();
  await page.getByLabel("Printed date").fill("01/2026");
  await page.getByRole("button", { name: "Confirm this date" }).click();
  await expect(page.locator('.decision [data-status="CONFIRMED_BY_OFFICER"]')).toContainText("expired");
  await page.getByRole("button", { name: "I have replaced this item" }).click();
  await expect(page.locator(".decision")).toContainText("Removed item: 2026-01");
  await context.unroute(CLOUD);
  await stubCloud(context, "08/2028");
  await photographItem(page);
  await expect(page.locator('.decision [data-status="RECTIFIED"]')).toBeVisible({ timeout: 20_000 });
});

test("the judge's walk shows results at once and the fault switch catches a shifted month", async ({ page, context }) => {
  await noDevice(context);
  await page.goto("/judge");
  await expect(page.getByTestId("provenance")).toContainText("written by hand", { timeout: 15_000 });
  await expect(page.locator(".mini li")).toHaveCount(18);
  await expect(page.locator('[data-testid="fault-result"] [data-status="FIX"]')).toBeVisible();
  await page.getByRole("button", { name: "Shift the phone's month" }).click();
  await expect(page.locator('[data-testid="fault-result"] [data-status="COCKED_HAT"]')).toBeVisible();
  await page.getByRole("button", { name: "Make both wrong the same way" }).click();
  await expect(page.locator('[data-testid="fault-result"] [data-status="FIX"]')).toBeVisible();
  await expect(page.getByRole("alert")).toContainText("cannot catch");
  await page.getByRole("button", { name: "Read this label" }).first().click();
  await expect(page.getByTestId("live-result")).toContainText("no Firebase project");
});

test("the guided tour runs from keyboard and closes", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Guided tour" }).click();
  const tour = page.getByRole("dialog", { name: "Guided tour" });
  for (let i = 1; i <= 7; i++) {
    await expect(tour).toContainText(`Step ${i} of 7`);
    await expect(page.locator(".spotlight")).toBeVisible();
    await page.keyboard.press("ArrowRight");
  }
  await expect(tour).toBeHidden();
});

test("the report exports a PDF", async ({ page }) => {
  await page.goto("/report");
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PDF" }).click();
  const file = await download;
  const path = await file.path();
  const { readFileSync } = await import("node:fs");
  expect(readFileSync(path).subarray(0, 5).toString()).toBe("%PDF-");
  await file.saveAs("docs/sample-report.pdf");
});

test("the shell opens with no network once visited", async ({ browser }) => {
  const context = await browser.newContext({ serviceWorkers: "allow", baseURL: "http://localhost:4173" });
  const page = await context.newPage();
  await page.goto("/voyage");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(2000);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator(".eta h1")).toContainText("to pilot");
  await context.close();
});

test("a live read in the judge's walk is listed in the ledger", async ({ page, context }) => {
  await noDevice(context);
  await stubCloud(context, "08/2028");
  await page.goto(`${STUB}/ledger`);
  await expect(page.getByRole("link", { name: "Read a label now" })).toBeVisible();
  await page.goto(`${STUB}/judge`);
  await page.getByRole("button", { name: "Read this label" }).first().click();
  await expect(page.getByTestId("live-result")).toContainText("08/2028", { timeout: 20_000 });
  await page.locator(".navlinks").getByRole("link", { name: "Ledger" }).click();
  await expect(page.locator('tr[data-source="in_cloud"]')).toHaveCount(1);
  await expect(page.locator('tr[data-source="none"]')).toHaveCount(1);
});
