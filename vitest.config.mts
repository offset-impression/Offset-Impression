import { fileURLToPath } from "node:url";

import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    // Pure TypeScript units for now; component tests (jsdom) are added when UI logic needs them.
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
  },
});
