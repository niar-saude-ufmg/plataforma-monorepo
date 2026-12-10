import type { UserConfig } from "vitest/config";

export const testConfig = {
  globals: true,
  environment: "jsdom",
  setupFiles: "./src/tests/test-setup.ts",
  minWorkers: 2,
  maxWorkers: 2,
} satisfies UserConfig["test"];
