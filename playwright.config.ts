import { defineConfig, devices } from "@playwright/test";

const viewport = (name: string, width: number, height: number, touch = false) => ({
  name,
  testMatch: "matrix.spec.ts",
  use: { ...devices["Desktop Chrome"], viewport: { width, height }, hasTouch: touch, isMobile: touch },
});

export default defineConfig({
  testDir: "web/test/e2e",
  timeout: 90_000,
  fullyParallel: true,
  // A hosted runner has two cores. A retry that passes is still reported, as flaky.
  workers: process.env.CI ? 2 : 4,
  retries: process.env.CI ? 1 : 0,
  // The github reporter puts each failure, with its message, on the run's summary page.
  reporter: process.env.CI ? [["github"], ["list"]] : [["list"]],
  use: { baseURL: "http://localhost:4173", serviceWorkers: "block" },
  projects: [
    viewport("desktop", 1440, 900),
    viewport("laptop", 1280, 800),
    viewport("ipad-mini", 768, 1024, true),
    viewport("ipad-pro-11", 834, 1194, true),
    viewport("pixel-7", 412, 915, true),
    viewport("galaxy-s9", 360, 740, true),
    viewport("iphone-14", 390, 844, true),
    viewport("iphone-se", 375, 667, true),
    { name: "flows", testMatch: "flows.spec.ts", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: [
    {
      command: "npm run build -w web && npm run preview -w web",
      url: "http://localhost:4173",
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
      // These tests cover the build with no project, even where .env names one.
      env: { VITE_FIREBASE_API_KEY: "", VITE_FIREBASE_PROJECT_ID: "", VITE_FIREBASE_APP_ID: "", VITE_RECAPTCHA_SITE_KEY: "" },
    },
    // A build given a made-up project, so that the cloud path can be exercised against intercepted requests.
    {
      command: "node scripts/e2e_stub_server.mjs",
      url: "http://localhost:4174",
      reuseExistingServer: !process.env.CI,
      timeout: 240_000,
    },
  ],
});
