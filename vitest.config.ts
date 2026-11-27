import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["core/test/**/*.test.ts", "web/test/unit/**/*.test.ts", "eval/test/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["core/src/**/*.ts"],
      reporter: ["text", "json-summary"],
      thresholds: { lines: 95 },
    },
  },
});
