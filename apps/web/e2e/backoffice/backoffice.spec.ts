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
const BOOKER = "0875556666";
/** Seeded legacy captain account (role cut in X-1). */
const CAPTAIN = "0873315520";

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

/**
 * Sign in through the API without a new OTP request (the sandbox code is accepted as is), so the
 * 3-requests-per-10-minutes OTP limit used up by the /login tests doesn't bite.
 */
async function apiSignIn(page: Page, phone: string) {
  const r = await page.request.post("/api/v1/auth/verify", { data: { phone, otp: "123456", client: "web" } });
  expect(r.ok()).toBeTruthy();
  return ((await r.json()) as { user: { role: string } }).user;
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

// Signs in through the API (no new OTP request): the earlier tests already used ADMIN's OTP requests.
test("dashboard fits the screen with no sideways page scroll (admin, Host and resort views)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await apiSignIn(page, ADMIN);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "SEATOO Operations" })).toBeVisible();
  await expect(page.getByText("Force majeure (sailings suspended)")).toBeVisible();
  expect(await pageWidth(page)).toBeLessThanOrEqual(1280);

  // Every tab of the console, not only the first one.
  for (const name of ["Refunds due", "Bookings", "Partner applications", "Staff & partner accounts", "Delay log"]) {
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

test("X-1b: admin's Bookings tab lists Concierge bookings with search and status filter; old tabs are gone", async ({ page }) => {
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const created = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(5),
      returnDate: ymd(8),
      resortSlug: "akira-lipe",
      contact: { name: "Smoke Booker", phone: BOOKER },
      passengers: [
        { fullName: "Smoke Booker", idNumber: "AB1234567", nationality: "INTL" },
        { fullName: "Smoke Partner", idNumber: "AB7654321", nationality: "INTL" },
      ],
      pdpaAccepted: true,
    },
  });
  expect(created.status()).toBe(201);
  const { code } = ((await created.json()) as { booking: { code: string } }).booking;

  await apiSignIn(page, ADMIN);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "SEATOO Operations" })).toBeVisible();
  for (const gone of ["Overview", "Dispatch", "Sea Advisory", "Payouts"]) {
    await expect(page.getByRole("button", { name: gone })).toHaveCount(0);
  }
  await expect(page.getByRole("button", { name: /Sync live HDY flights/ })).toHaveCount(0);

  await page.getByRole("button", { name: "Bookings" }).click();
  const rows = page.getByTestId("ops-booking-row");
  await expect(rows.first()).toBeVisible();

  // Search by the local phone form finds the booking stored in +66 form.
  await page.getByRole("searchbox", { name: "Search bookings" }).fill(BOOKER);
  const row = rows.filter({ hasText: code });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Smoke Booker");
  await expect(row).toContainText("FD3102");
  await expect(row).toContainText("2 pax");
  await expect(row).toContainText("Akira");
  await expect(row.locator('[data-status="pending_payment"]')).toBeVisible();

  // Search by code, then a status the booking doesn't have hides it.
  await page.getByRole("searchbox", { name: "Search bookings" }).fill(code);
  await expect(rows).toHaveCount(1);
  await page.getByRole("combobox", { name: "Status" }).selectOption("cancelled");
  await expect(rows).toHaveCount(0);
  await expect(page.getByText("No bookings found.")).toBeVisible();
  await page.getByRole("combobox", { name: "Status" }).selectOption("pending_payment");
  await expect(rows).toHaveCount(1);
});

test("X-1b: a leftover captain account gets the no-access screen, not a crash or redirect loop", async ({ page }) => {
  const r = await page.request.post("/api/v1/auth/verify", { data: { phone: CAPTAIN, otp: "123456", client: "web" } });
  const role = r.ok() ? ((await r.json()) as { user: { role: string } }).user.role : null;
  test.skip(role !== "captain", "no seeded captain account in this database");

  for (const path of ["/dashboard", "/dashboard?view=admin"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.getByTestId("no-backoffice-access")).toBeVisible();
    await expect(page.getByText("This account has no Backoffice access")).toBeVisible();
  }
  // The cut portal URLs no longer exist.
  for (const path of ["/partner/captain", "/partner/shop", "/partner/brand"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
  }
});
