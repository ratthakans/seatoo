import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

/** One test runner for TypeScript across the platform, website and backoffice (S-2). */
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./apps/web/src", import.meta.url)) },
  },
  // apps/web uses "jsx": "preserve" (Next compiles it); tests need the automatic runtime.
  esbuild: { jsx: "automatic" },
  test: {
    include: ["packages/*/src/**/*.test.ts", "apps/web/src/**/*.test.{ts,tsx}"],
    environment: "node",
  },
});
