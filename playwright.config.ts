import { defineConfig, devices } from "@playwright/test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

/**
 * Smoke tests for the web products and the API (S-2).
 * Runs against `next start` (build first) with a throwaway database and sandbox OTP (123456).
 * One project per product: `npx playwright test --project=website`.
 */
const PORT = Number(process.env.SMOKE_PORT || 3200);
const dbDir = process.env.SEATOO_DB_DIR || mkdtempSync(join(tmpdir(), "seatoo-smoke-"));

export default defineConfig({
  testDir: "apps/web/e2e",
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: { baseURL: `http://127.0.0.1:${PORT}`, trace: "retain-on-failure" },
  projects: [
    { name: "platform", testDir: "apps/web/e2e/platform" },
    { name: "website", testDir: "apps/web/e2e/website", use: { ...devices["Pixel 7"] } },
    { name: "backoffice", testDir: "apps/web/e2e/backoffice", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `npx next start -p ${PORT}`,
    cwd: "apps/web",
    url: `http://127.0.0.1:${PORT}/api/v1/eligibility?flight=FD3102`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      SEATOO_DB_DIR: dbDir,
      OTP_SANDBOX: "1",
      PAYMENTS_SANDBOX: "1",
      SEATOO_SAME_DAY_LEAD_MIN: "-1440",
      NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${PORT}`,
    },
  },
});
