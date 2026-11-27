// Builds the app with a made-up Firebase project and serves it on 4174. Tests intercept every
// request that would reach Google, so nothing here uses a real key.
import { build, preview } from "vite";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "web");
Object.assign(process.env, {
  VITE_FIREBASE_API_KEY: "stub-key",
  VITE_FIREBASE_AUTH_DOMAIN: "stub-project.firebaseapp.com",
  VITE_FIREBASE_PROJECT_ID: "stub-project",
  VITE_FIREBASE_APP_ID: "1:1:web:stub",
  VITE_RECAPTCHA_SITE_KEY: "",
});
const common = { root, configFile: join(root, "vite.config.ts"), logLevel: "warn" };
await build({ ...common, build: { outDir: "dist-e2e", emptyOutDir: true } });
const server = await preview({ ...common, build: { outDir: "dist-e2e" }, preview: { port: 4174, strictPort: true } });
server.printUrls();
