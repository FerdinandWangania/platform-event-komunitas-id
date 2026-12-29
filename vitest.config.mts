import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["{tests,src}/**/*.test.{ts,tsx}"],
    exclude: [
      "**/node_modules/**",
      "**/tests/e2e/**",
      "**/tests/integration/**",
    ],
  },
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
});
