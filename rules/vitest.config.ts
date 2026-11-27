import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["rules/**/*.test.ts"], testTimeout: 60000, hookTimeout: 60000, fileParallelism: false } });
