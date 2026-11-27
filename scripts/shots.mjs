// Screenshots for the README and a silent recording of the guided tour, from a running preview.
//   npm run build && npm run preview    then    node scripts/shots.mjs [--video]
import { chromium } from "@playwright/test";
import { spawnSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:4173";
mkdirSync("docs/img", { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, serviceWorkers: "block", reducedMotion: "reduce" });

const shots = [
  ["/", "docs/hero.png", null],
  ["/voyage", "docs/img/voyage.png", null],
  ["/item/lr-01", "docs/img/fix.png", ".decision"],
  ["/item/fl-02", "docs/img/cocked-hat.png", ".decision"],
  ["/report", "docs/img/report.png", null],
];
for (const [path, file, anchor] of shots) {
  await page.goto(BASE + path);
  await page.locator("main h1").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  if (anchor) await page.locator(anchor).evaluate((el) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 150));
  await page.waitForTimeout(400);
  await page.screenshot({ path: file });
  console.log(file);
}
await page.close();

if (process.argv.includes("--video")) {
  mkdirSync("release/video-raw", { recursive: true });
  const size = { width: 1280, height: 720 };
  const context = await browser.newContext({ viewport: size, serviceWorkers: "block", recordVideo: { dir: "release/video-raw", size } });
  const tour = await context.newPage();
  await tour.goto(`${BASE}/voyage?tour=1&render=1`);
  await tour.getByRole("dialog", { name: "Guided tour" }).waitFor();
  await tour.getByRole("dialog", { name: "Guided tour" }).waitFor({ state: "hidden", timeout: 200_000 });
  const video = tour.video();
  await context.close();
  const webm = await video.path();
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", webm, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "release/crossbearing-tour-draft.mp4"], { stdio: "inherit" });
  if (r.status === 0) rmSync("release/video-raw", { recursive: true, force: true });
  console.log("release/crossbearing-tour-draft.mp4");
}
await browser.close();
