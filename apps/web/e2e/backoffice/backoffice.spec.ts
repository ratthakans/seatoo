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
/** Seeded pier Host account. */
const PIER = "0748821900";
/** Seeded driver account. */
const DRIVER = "0819902145";
const RIDER = "0876667777";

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
  await expect(page.getByRole("button", { name: "Today", exact: true })).toBeVisible();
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
test("dashboard fits the screen with no sideways page scroll (admin, Host, resort and driver views)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await apiSignIn(page, ADMIN);
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "SEATOO Operations" })).toBeVisible();
  // Gate 4 Vans is the first (default) tab.
  await expect(page.getByTestId("dispatch-panel")).toBeVisible();
  await page.getByRole("button", { name: "Guarantee cases" }).click();
  await expect(page.getByText("Force majeure (sailings suspended)")).toBeVisible();
  expect(await pageWidth(page)).toBeLessThanOrEqual(1280);

  // Every tab of the console, not only the first one.
  for (const name of [
    "Gate 4 Vans",
    "Bookings",
    "Refunds due",
    "Auto-Ops & Gate 2",
    "Catalog & Quotas",
    "Partner applications",
    "Staff & partner accounts",
    "Delay log",
  ]) {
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
    for (const view of ["pier", "resort", "driver"]) {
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
  // P-22: the default list is the last 30 days, and says so.
  await expect(page.getByTestId("ops-search-note")).toContainText("last 30 days");

  // P-22: 3+ characters search every booking on the server — a passenger (not the contact) name is found.
  await page.getByRole("searchbox", { name: "Search bookings" }).fill("smoke partner");
  await expect(page.getByTestId("ops-search-note")).toContainText("across all dates");
  await expect(rows.filter({ hasText: code })).toHaveCount(1);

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

test("X-2: cut portal URLs are gone", async ({ page }) => {
  for (const path of ["/partner/captain", "/partner/shop", "/partner/brand"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
  }
});

test("R-3: a signed-in driver is sent to the trip link; runs are pier/admin only; admin sees them read-only", async ({ page }) => {
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const date = ymd(6);
  const returnDate = ymd(9);
  const created = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date,
      returnDate,
      resortSlug: "akira-lipe",
      contact: { name: "Drivetest Rider", phone: RIDER },
      passengers: [
        { fullName: "Drivetest Rider", idNumber: "AB1112223", nationality: "INTL" },
        { fullName: "Drivetest Friend", idNumber: "AB3332221", nationality: "INTL" },
        { fullName: "Drivetest Kid", idNumber: "AB5556667", nationality: "INTL" },
      ],
      pdpaAccepted: true,
    },
  });
  expect(created.status()).toBe(201);
  const { code } = ((await created.json()) as { booking: { code: string } }).booking;
  const pay = await page.request.post(`/api/v1/bookings/${code}/pay`, { data: { method: "promptpay" } });
  expect(pay.ok(), "PAYMENTS_SANDBOX=1 must be set for smoke").toBeTruthy();
  expect(((await pay.json()) as { status: string }).status).toBe("successful");

  // Driver: no runs list and no step buttons — just "your trips come by link".
  const user = await apiSignIn(page, DRIVER);
  expect(user.role).toBe("driver");
  expect((await page.request.get(`/api/v1/driver/runs?date=${date}`)).status()).toBe(403);
  const ev = await page.request.post("/api/v1/driver/events", { data: { bookingCode: code, event: "at_gate_4" } });
  expect(ev.status()).toBe(403);
  expect(((await ev.json()) as { error: string }).error).toBe("use_driver_link");
  await page.goto("/dashboard");
  await expect(page.getByTestId("driver-use-link")).toBeVisible();
  await expect(page.getByTestId("driver-use-link")).toContainText("link SEATOO sends for that trip");
  await expect(page.getByTestId("driver-run")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Staff & partner accounts" })).toHaveCount(0);
  await expect(page.getByText(/earnings/i)).toHaveCount(0);

  // Pier Host may read the runs.
  await signOut(page);
  await apiSignIn(page, PIER);
  expect((await page.request.get(`/api/v1/driver/runs?date=${date}`)).status()).toBe(200);

  // Admin opens the driver view read-only.
  await signOut(page);
  await apiSignIn(page, ADMIN);
  expect((await page.request.get(`/api/v1/driver/runs?date=${date}`)).status()).toBe(200);
  await page.goto("/dashboard?view=driver");
  await expect(page.getByTestId("driver-view")).toBeVisible();
  await page.getByLabel("Date").fill(date);
  const toPier = page.locator('[data-testid="driver-run"][data-direction="to_pier"]');
  const party = toPier.getByTestId("driver-run-booking").filter({ hasText: code });
  await expect(party).toHaveCount(1);
  await expect(party).toContainText("Drivetest");
  await expect(party).not.toContainText("Rider");
  await expect(party).toContainText("3 pax");
  await expect(party).toContainText("FD3102");
  await expect(page.getByRole("button", { name: /At Gate 4|Picked up|At Pier/ })).toHaveCount(0);

  // Return day: the guest hasn't picked a return boat yet.
  await page.getByLabel("Date").fill(returnDate);
  const back = page.locator('[data-testid="driver-run"][data-direction="to_airport"]').filter({ hasText: code });
  await expect(back).toContainText("Return boat not chosen yet");
  await expect(back).toContainText("Drivetest");

  // A day with nothing booked.
  await page.getByLabel("Date").fill(ymd(200));
  await expect(page.getByTestId("driver-no-runs")).toBeVisible();
});

test("R-3: Gate 4 dispatch needs a chosen active driver and a confirm step; save without messaging gives the driver link", async ({
  page,
}) => {
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const created = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(12),
      returnDate: ymd(15),
      resortSlug: "akira-lipe",
      contact: { name: "Dispatch Guest", phone: "0879990001" },
      passengers: [{ fullName: "Dispatch Guest", idNumber: "AB1357913", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(created.status()).toBe(201);
  const { code } = ((await created.json()) as { booking: { code: string } }).booking;
  const pay = await page.request.post(`/api/v1/bookings/${code}/pay`, { data: { method: "promptpay" } });
  expect(pay.ok(), "PAYMENTS_SANDBOX=1 must be set for smoke").toBeTruthy();

  await apiSignIn(page, ADMIN);
  const on = await page.request.post("/api/v1/ops/drivers", {
    data: { name: "Smoke Vandriver", phone: "0812345678", vanPlate: "SMK 1111" },
  });
  expect(on.status()).toBe(201);
  const off = await page.request.post("/api/v1/ops/drivers", {
    data: { name: "Retired Vandriver", phone: "0812345679", vanPlate: "OLD 9999", active: false },
  });
  expect(off.status()).toBe(201);

  await page.goto("/dashboard");
  const panel = page.getByTestId("dispatch-panel");
  await expect(panel).toBeVisible();
  await panel.getByRole("button", { name: "All upcoming" }).click();
  const row = panel.getByTestId("dispatch-row").filter({ hasText: code });
  await expect(row).toBeVisible();

  // No default driver: must choose. Inactive drivers are not offered.
  const picker = row.getByRole("combobox", { name: "Choose driver" });
  await expect(picker).toHaveValue("");
  await expect(row.getByRole("button", { name: /Assign Gate 4 van/ })).toBeDisabled();
  await expect(picker.locator("option", { hasText: "Retired Vandriver" })).toHaveCount(0);
  await expect(panel).not.toContainText("Retired Vandriver");
  await picker.selectOption({ label: "Smoke Vandriver (SMK 1111)" });
  await row.getByRole("textbox", { name: "Van time" }).fill("09:15");
  await row.getByRole("button", { name: /Assign Gate 4 van/ }).click();

  // Confirm step shows exactly what the guest will get; nothing sent yet.
  const dialog = page.getByTestId("dispatch-confirm");
  await expect(dialog.getByTestId("confirm-driver")).toHaveText("Smoke Vandriver");
  await expect(dialog.getByTestId("confirm-plate")).toHaveText("SMK 1111");
  await expect(dialog.getByTestId("confirm-time")).toHaveText("09:15");
  await expect(dialog.getByTestId("confirm-pickup")).toHaveText("Gate 4");
  await dialog.getByRole("button", { name: "Save without messaging the guest" }).click();
  await expect(dialog).toBeHidden();

  await expect(row.getByTestId("driver-link")).toContainText("/driver/run/");
  await expect(row.getByRole("button", { name: "Copy link" })).toBeVisible();
  await expect(row).toContainText("Smoke Vandriver (SMK 1111) 09:15");
});

test("R-12: a failed load shows an error card with retry, never 0", async ({ page }) => {
  await apiSignIn(page, ADMIN);
  await page.route("**/api/v1/ops/bookings**", (route) => route.fulfill({ status: 500, body: JSON.stringify({ error: "server_error" }) }));
  await page.route("**/api/v1/ops/drivers", (route) => route.fulfill({ status: 500, body: JSON.stringify({ error: "server_error" }) }));
  await page.goto("/dashboard");
  const panel = page.getByTestId("dispatch-panel");
  await expect(panel.getByTestId("load-error")).toHaveCount(2);
  await expect(panel.getByRole("button", { name: "Try again" }).first()).toBeVisible();
  await expect(panel).not.toContainText("Drivers (0)");
  await expect(panel.getByTestId("dispatch-empty")).toHaveCount(0);

  await page.getByRole("button", { name: "Bookings" }).click();
  await expect(page.getByTestId("load-error")).toBeVisible();
  await expect(page.getByText("No bookings found.")).toHaveCount(0);

  await page.route("**/api/v1/resort/arrivals**", (route) =>
    route.fulfill({ status: 500, body: JSON.stringify({ error: "server_error" }) }),
  );
  await page.goto("/dashboard?view=resort");
  await expect(page.getByTestId("load-error")).toBeVisible();
  await expect(page.getByText("฿0")).toHaveCount(0);
  await expect(page.getByText("All on track")).toHaveCount(0);
  await expect(page.getByText("0 bookings")).toHaveCount(0);
});

test("Host view: no airport check-in for the pier Host; beach check-in asks first", async ({ page }) => {
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const created = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3100",
      date: ymd(0),
      returnDate: ymd(3),
      resortSlug: "akira-lipe",
      contact: { name: "Beach Guest", phone: "0879990002" },
      passengers: [{ fullName: "Beach Guest", idNumber: "AB2468135", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(created.status(), await created.text()).toBe(201);
  const { code } = ((await created.json()) as { booking: { code: string } }).booking;
  const pay = await page.request.post(`/api/v1/bookings/${code}/pay`, { data: { method: "promptpay" } });
  expect(pay.ok(), "PAYMENTS_SANDBOX=1 must be set for smoke").toBeTruthy();

  await page.setViewportSize({ width: 375, height: 812 });
  await apiSignIn(page, PIER);
  await page.goto("/dashboard");
  await expect(page.getByText("Checked in at pier")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search today's guests" }).fill(code);
  const beach = page.getByTestId("checkin-beach");
  await expect(beach).toHaveCount(1);
  await expect(page.getByTestId("checkin-pier")).toHaveCount(1);
  await expect(page.getByTestId("checkin-airport")).toHaveCount(0);

  // Dismissing the confirm sends nothing.
  page.once("dialog", (d) => {
    expect(d.message()).toContain("completed");
    void d.dismiss();
  });
  await beach.click();
  await expect(beach).toBeEnabled();
  await expect(beach).toContainText("Check in");

  // Accepting it checks the guest in at the beach.
  page.once("dialog", (d) => void d.accept());
  await beach.click();
  await expect(beach).toBeDisabled();

  // Admin still has airport check-in in the Host view.
  await signOut(page);
  await apiSignIn(page, ADMIN);
  await page.goto("/dashboard?view=pier");
  await page.getByRole("searchbox", { name: "Search today's guests" }).fill(code);
  await expect(page.getByTestId("checkin-airport")).toHaveCount(1);
});

test("P-20: admin refunds a paid booking from the Bookings tab; a second refund is refused", async ({ page }) => {
  const REFUNDEE = "0878889999";
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const created = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(7),
      returnDate: ymd(10),
      resortSlug: "akira-lipe",
      contact: { name: "Refund Guest", phone: REFUNDEE },
      passengers: [{ fullName: "Refund Guest", idNumber: "AB2468024", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(created.status()).toBe(201);
  const { code } = ((await created.json()) as { booking: { code: string } }).booking;
  const pay = await page.request.post(`/api/v1/bookings/${code}/pay`, { data: { method: "promptpay" } });
  expect(pay.ok(), "PAYMENTS_SANDBOX=1 must be set for smoke").toBeTruthy();

  await apiSignIn(page, ADMIN);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Bookings" }).click();
  await page.getByRole("searchbox", { name: "Search bookings" }).fill(code);
  const row = page.getByTestId("ops-booking-row").filter({ hasText: code });
  await expect(row.locator('[data-status="confirmed"]')).toBeVisible();

  // Confirm step: shows the booking, guest, amount and that it can't be undone.
  await row.getByRole("button", { name: "Refund" }).click();
  const dialog = page.getByTestId("refund-dialog");
  await expect(dialog).toContainText(code);
  await expect(dialog).toContainText("Refund Guest");
  await expect(dialog).toContainText("can't be undone");

  // Amount over the total is refused before anything is sent.
  await dialog.locator('input[name="amountThb"]').fill("999999");
  await expect(dialog).toContainText("no more than the amount paid");
  await expect(dialog.getByRole("button", { name: /Confirm/ })).toBeDisabled();
  await dialog.locator('input[name="amountThb"]').fill("");
  await dialog.locator('input[name="reason"]').fill("Smoke refund");
  await dialog.getByRole("button", { name: /Confirm refund/ }).click();
  await expect(dialog).toBeHidden();

  // Full refund → cancelled + "Refunded ฿X", and no refund button any more.
  await expect(row.getByTestId("refunded-badge")).toContainText("Refunded ฿");
  await expect(row.locator('[data-status="cancelled"]')).toBeVisible();
  await expect(row.getByRole("button", { name: "Refund" })).toHaveCount(0);

  // A second refund is refused by the server.
  const again = await page.request.post(`/api/v1/ops/bookings/${code}/refund`, { data: {} });
  expect(again.status()).toBe(409);
  expect(((await again.json()) as { error: string }).error).toBe("already_refunded");
});

test("P-18: a Host confirms tomorrow's return boat from the Going back list", async ({ page }) => {
  const RETURNER = "0871112222";
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const created = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(0),
      returnDate: ymd(1),
      resortSlug: "akira-lipe",
      contact: { name: "Return Guest", phone: RETURNER },
      passengers: [
        { fullName: "Return Guest", idNumber: "AB9081726", nationality: "INTL" },
        { fullName: "Return Friend", idNumber: "AB6271809", nationality: "INTL" },
      ],
      pdpaAccepted: true,
    },
  });
  expect(created.status(), await created.text()).toBe(201);
  const { code } = ((await created.json()) as { booking: { code: string } }).booking;
  const pay = await page.request.post(`/api/v1/bookings/${code}/pay`, { data: { method: "promptpay" } });
  expect(pay.ok(), "PAYMENTS_SANDBOX=1 must be set for smoke").toBeTruthy();

  await page.setViewportSize({ width: 375, height: 812 });
  const user = await apiSignIn(page, PIER);
  expect(user.role).toBe("pier");
  await page.goto("/dashboard");
  const section = page.getByTestId("host-returns");
  await expect(section.getByRole("heading", { name: /Going back/ })).toBeVisible();
  await section.getByRole("button", { name: "Back today" }).click();
  await section.getByRole("button", { name: "Back tomorrow" }).click();
  await expect(section.getByRole("button", { name: "Back tomorrow" })).toHaveAttribute("aria-pressed", "true");

  const row = section.getByTestId("return-row").filter({ hasText: code });
  await expect(row).toContainText("Return Guest");
  await expect(row).toContainText("2 pax");
  await expect(row.getByTestId("return-state")).toContainText("No boat yet");
  await expect(row).toHaveAttribute("data-state", "unchosen");
  await expect(row.getByRole("link", { name: /Call/ })).toHaveAttribute("href", /^tel:/);
  await expect(row.getByRole("link", { name: "WhatsApp" })).toHaveAttribute("href", /^https:\/\/wa\.me\/66/);

  await row.getByRole("radio", { name: /^11:30/ }).click();
  await row.getByTestId("return-confirm").click();
  await expect(row).toHaveAttribute("data-state", "confirmed");
  await expect(row.getByTestId("return-state")).toContainText("Confirmed with the guest");
  await expect(row.getByTestId("return-boat")).toHaveText("11:30");
  expect(await pageWidth(page)).toBeLessThanOrEqual(375);

  // Stays confirmed after a reload (the server saved it).
  await page.reload();
  await page.getByTestId("host-returns").getByRole("button", { name: "Back tomorrow" }).click();
  const again = page.getByTestId("host-returns").getByTestId("return-row").filter({ hasText: code });
  await expect(again).toHaveAttribute("data-state", "confirmed");
  await expect(again.getByTestId("return-boat")).toHaveText("11:30");
});

test("GL-1/GL-2: admin's catalog tab shows sale status and only verified ratings", async ({ page }) => {
  await apiSignIn(page, ADMIN);
  await page.goto("/dashboard");
  await page.getByRole("button", { name: "Catalog & Quotas" }).click();
  const onSale = page.locator('[data-sale-status="on_sale"]');
  await expect(onSale).toHaveCount(1);
  await expect(onSale).toHaveText("On sale");
  await expect(page.locator('[data-sale-status="enquire_only"]').first()).toHaveText("Enquire only (no signed partner)");
  await expect(page.getByText(/BOOKABLE_SLUGS/)).toBeVisible();
  // Fresh DB has no reviews, so no stars anywhere — just the honest "no verified reviews" line.
  await expect(page.getByText(/No verified reviews yet/).first()).toBeVisible();
  await expect(page.getByText(/★/)).toHaveCount(0);
});
