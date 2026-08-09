import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
    // Pin timezone so Date-based tests (body clock, sleep timing) are
    // deterministic regardless of the machine running them.
    env: { TZ: "UTC" },
  },
});
