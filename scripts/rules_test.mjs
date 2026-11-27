// Runs the rules tests on the Firestore emulator. Everything it downloads stays in .tools.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const result = spawnSync(
  'npx --yes firebase-tools@13.35.1 emulators:exec --only auth,firestore --project demo-crossbearing "npx vitest run -c rules/vitest.config.ts"',
  {
    cwd: root,
    shell: true,
    stdio: "inherit",
    env: { ...process.env, FIREBASE_EMULATORS_PATH: join(root, ".tools", "emulators"), XDG_CONFIG_HOME: join(root, ".tools", "config") },
  },
);
process.exit(result.status ?? 1);
