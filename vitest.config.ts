import { defineConfig } from "vitest/config";

// Separate from vite.config.ts: that file rewrites `process.env` for the browser bundle, which Node tests must not see.
export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    environment: "node",
  },
});
