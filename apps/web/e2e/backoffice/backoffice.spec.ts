import { expect, test, type Page } from "@playwright/test";

/**
 * Backoffice smoke (B-1): sign-in through the website's /login, role routing on /dashboard,
 * ops creating a Host, the Host's screen, and approving a resort application.
 * Runs on a throwaway DB with sandbox OTP 123456 (see playwright.config.ts).
 */

const ADMIN = "0800000000";
const HOST = "0872223333";
const GUEST = "0873334444";
const RESORT = "0874445555";

/** English UI so assertions read like the screens. */
async function useEnglish(page: Page) {
  const url = new URL(test.info().project.use.baseURL ?? "http://127.0.0.1:3200");
  await page.context().addCookies([{ name: "lang", value: "en", domain: url.hostname, path: "/" }]);
}

/** Phone + OTP on Website's /login (W-3). Only relies on the form's tel / one-time-code inputs and submit button. */
async function signIn(page: Page, phone: string, next = "/dashboard") {
  await page.goto(`/login?next=${encodeURIComponent(next)}`);
  await page.locator('input[type="tel"]').fill(phone);
  await page.locator('form button[type="submit"]').click();
  await page.locator('input[autocomplete="one-time-code"]').fill("123456");
  await page.locator('form button[type="submit"]').click();
}

async function signOut(page: Page) {
  await page.context().clearCookies();
  await useEnglish(page);
}

test.beforeEach(async ({ page }) => {
  await useEnglish(page);
});

test("signed-out visitors are sent to /login and back to /dashboard", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login\?next=(%2F|\/)dashboard$/);
});

test("admin signs in and sees the ops console", async ({ page }) => {
  await signIn(page, ADMIN);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("heading", { name: "SEATOO Operations" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Partner applications" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Staff & partner accounts" })).toBeVisible();
});

test("admin creates a Host, who then signs in and sees today's Host view", async ({ page }) => {
  await signIn(page, ADMIN);
  await page.getByRole("button", { name: "Staff & partner accounts" }).click();
  await page.getByRole("button", { name: "Add account" }).click();

  const dialog = page.getByRole("dialog");
  await dialog.locator('input[name="phone"]').fill(HOST);
  await dialog.locator('input[name="name"]').fill("Smoke Host");
  await dialog.locator('select[name="role"]').selectOption("pier");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog).toBeHidden();

  const row = page.getByTestId("staff-row").filter({ hasText: HOST });
  await expect(row).toContainText("Smoke Host");
  await expect(row).toContainText("SEATOO Host");

  await signOut(page);
  await signIn(page, HOST);
  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(page.getByRole("button", { name: "Today" })).toBeVisible();
  await expect(page.getByText("Checked in at pier")).toBeVisible();
  // A Host has no ops console.
  await expect(page.getByRole("button", { name: "Staff & partner accounts" })).toHaveCount(0);
});

test("a guest is sent from /dashboard to /account", async ({ page }) => {
  await signIn(page, GUEST, "/account");
  await page.waitForURL(/\/account/);
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/account$/);
  // /account is Website's "My trips" (W-3).
  await expect(page.getByRole("heading", { name: "My trips" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Staff & partner accounts" })).toHaveCount(0);
});

test("admin approves a resort application and its login works", async ({ page, request }) => {
  const created = await request.post("/api/v1/partner-leads", {
    data: { resort: "Smoke Bay Resort", contact: "Khun Smoke", email: "smoke@example.com", phone: RESORT, intent: "loi", website: "" },
  });
  expect(created.status()).toBe(201);

  await signIn(page, ADMIN);
  await page.getByRole("button", { name: "Partner applications" }).click();
  const card = page.getByTestId("partner-application").filter({ hasText: "Smoke Bay Resort" });
  await expect(card).toContainText("New");
  await card.getByRole("button", { name: "Approve" }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.locator('input[name="resortSlug"]')).toHaveValue("smoke-bay-resort");
  await dialog.getByRole("button", { name: "Approve and create login" }).click();
  await expect(dialog.getByTestId("approved-login")).toContainText("Resort login created");
  await expect(dialog.getByTestId("approved-login")).toContainText(RESORT);
  await expect(dialog.getByTestId("approved-login")).toContainText("/r/smoke-bay-resort");
  await dialog.getByRole("button", { name: "Close" }).first().click();
  await expect(card).toContainText("Approved");

  // The new resort login works and is a resort account.
  await request.post("/api/v1/auth/otp", { data: { phone: RESORT } });
  const r = await request.post("/api/v1/auth/verify", { data: { phone: RESORT, otp: "123456", client: "app" } });
  expect(r.ok()).toBeTruthy();
  const { user } = (await r.json()) as { user: { role: string; resortSlug?: string } };
  expect(user).toMatchObject({ role: "resort", resortSlug: "smoke-bay-resort" });
});

/** D-2: the page itself never scrolls sideways — wide content scrolls inside its own box. */
async function pageWidth(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth);
}

// Signs in through the API (no new OTP request): the earlier tests already used ADMIN's
// 3 OTP requests per 10 minutes. The sandbox code is accepted without a fresh request.
test("dashboard fits the screen with no sideways page scroll (admin, Host and resort views)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const r = await page.request.post("/api/v1/auth/verify", { data: { phone: ADMIN, otp: "123456", client: "web" } });
  expect(r.ok()).toBeTruthy();
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "SEATOO Operations" })).toBeVisible();
  await expect(page.getByText("Force majeure (sailings suspended)")).toBeVisible();
  expect(await pageWidth(page)).toBeLessThanOrEqual(1280);

  // Every tab of the console, not only the first one.
  for (const name of ["Partner applications", "Staff & partner accounts", "Delay log", "Overview", "Bookings", "Dispatch"]) {
    await page.getByRole("button", { name, exact: false }).first().click();
    expect(await pageWidth(page), `tab "${name}"`).toBeLessThanOrEqual(1280);
  }

  // Sidebar shows the plain role name, never an internal word.
  await expect(page.getByRole("link", { name: "Driver", exact: true })).toBeVisible();
  await expect(page.getByText(/legacy/i)).toHaveCount(0);

  for (const vp of [
    { width: 1280, height: 800 },
    { width: 375, height: 812 },
  ]) {
    await page.setViewportSize(vp);
    for (const view of ["pier", "resort"]) {
      await page.goto(`/dashboard?view=${view}`);
      await expect(page.getByText("Support mode:").or(page.getByText("Viewing as resort:"))).toBeVisible();
      expect(await pageWidth(page), `?view=${view} at ${vp.width}px`).toBeLessThanOrEqual(vp.width);
    }
  }
});
