import { expect, test, type Page } from "@playwright/test";

/**
 * Website smoke (W-3). Runs on a phone viewport against `next start` with a throwaway DB
 * and sandbox OTP 123456 (see playwright.config.ts). The site defaults to Thai.
 */

const newPhone = () => `08${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;

test("home page loads", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.ok()).toBeTruthy();
  await expect(page.locator("h1").first()).toBeVisible();
  await expect(page.getByRole("link", { name: /SEATOO/i }).first()).toBeVisible();
});

test("eligibility check: FD3102 makes the 13:30 boat", async ({ page }) => {
  await page.goto("/planner");
  await page.getByPlaceholder("FD3102").fill("FD3102");
  const result = page.getByText(/FD3102 (เข้าเงื่อนไข|is covered)/).locator("xpath=..");
  await expect(result).toBeVisible({ timeout: 15_000 });
  await expect(result).toContainText("13:30");
  await expect(result).toContainText("08:05");
});

test("signed-out /account redirects to /login", async ({ page }) => {
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login\?next=%2Faccount$/);
  await expect(page.locator('input[name="phone"]')).toBeVisible();
});

test("sign up via /register with a new phone lands on /account", async ({ page }) => {
  await page.goto("/register");
  await page.locator('input[name="name"]').fill("Smoke Guest");
  await page.locator('input[name="phone"]').fill(newPhone());
  await page.locator("main form").getByRole("button", { name: "ส่งรหัส", exact: true }).click();

  const otp = page.locator('input[name="otp"]');
  await expect(otp).toBeVisible();
  // The code is only hinted because the API said mode: "sandbox"; it is never pre-filled.
  await expect(otp).toHaveValue("");
  await expect(page.getByText("123456")).toBeVisible();
  await otp.fill("123456");
  await page.locator("main form").getByRole("button", { name: "สร้างบัญชี", exact: true }).click();

  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("heading", { name: "ทริปของฉัน" })).toBeVisible();
  await expect(page.locator("main").getByText(/Smoke Guest ·/)).toBeVisible();

  // Signed in → /login bounces to the guest's home.
  await page.goto("/login");
  await expect(page).toHaveURL(/\/account$/);

  // Sign out → /account needs sign-in again.
  await page.getByRole("button", { name: "ออกจากระบบ" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/account");
  await expect(page).toHaveURL(/\/login/);
});

test("/login ignores an off-site next", async ({ page }) => {
  await page.goto("/login?next=//evil.example");
  await page.locator('input[name="phone"]').fill(newPhone());
  await page.locator("main form").getByRole("button", { name: "ส่งรหัส", exact: true }).click();
  await page.locator('input[name="otp"]').fill("123456");
  await page.locator("main form").getByRole("button", { name: "เข้าสู่ระบบ", exact: true }).click();
  await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/account$/);
});

test("/register/partner submits a resort application", async ({ page }) => {
  await page.goto("/register/partner");
  await expect(page.getByText(/SEATOO Host/).first()).toBeVisible();
  await page.locator('input[autocomplete="organization"]').fill("Smoke Beach Resort");
  await page.locator('input[autocomplete="name"]').fill("Smoke Owner");
  await page.locator('input[autocomplete="email"]').fill("owner@example.com");
  await page.locator("main form").getByRole("button", { name: "ส่งข้อมูล", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("ได้รับข้อมูลแล้ว");
});

test("W-4: planner → Book now → pick resort → /r/[slug] prefilled and checked", async ({ page }) => {
  await page.goto("/planner");
  await expect(page).toHaveTitle("Flight checker · SEATOO");
  const date = await page.locator('input[type="date"]').inputValue();
  expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await page.getByPlaceholder("FD3102").fill("FD3102");
  await page.getByRole("button", { name: "จองเลย" }).click();
  await page.getByRole("link", { name: /Akira Lipe Resort/ }).click();

  await expect(page).toHaveURL(new RegExp(`/r/akira-lipe\\?flight=FD3102&date=${date}$`));
  await expect(page).toHaveTitle("Hat Yai airport → Akira Lipe Resort · SEATOO");
  await expect(page.getByPlaceholder("FD3102")).toHaveValue("FD3102");
  await expect(page.locator('input[type="date"]')).toHaveValue(date);
  // Eligibility runs on load, exactly as if typed.
  await expect(page.getByText(/FD3102 (เข้าเงื่อนไข|is covered)/)).toBeVisible({ timeout: 15_000 });

  // Step 2: the back button stays on one line next to the submit button.
  await page.getByRole("button", { name: /ต่อไป: ข้อมูลผู้เดินทาง/ }).click();
  const back = page.getByRole("button", { name: "ย้อนกลับ" });
  await expect(back).toBeVisible();
  const box = await back.boundingBox();
  expect(box?.height ?? 0).toBeLessThanOrEqual(52);
});

test("W-4: bad ?flight / ?date are ignored on /r/[slug]", async ({ page }) => {
  await page.goto("/r/mali-resort?flight=%3Cx%3E&date=2001-01-01");
  await expect(page.getByPlaceholder("FD3102")).toHaveValue("");
  await expect(page.locator('input[type="date"]')).toHaveValue("");
});

test("W-4: home page lets a direct guest pick a resort or check a flight", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/^SEATOO — /);
  await expect(page.locator('main a[href="/r/bulow-casa"]')).toBeVisible();
  await expect(page.locator('main a[href="/planner"]').first()).toBeVisible();
});

test("W-5/W-6: home booking bar submits to /r/<resort> with flight, date and travellers", async ({ page }) => {
  const date = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  await page.goto("/");
  const bar = page.getByRole("form", { name: "จองรถ–เรือไปเกาะหลีเป๊ะ" });
  await bar.getByLabel("รีสอร์ตที่คุณพัก").selectOption("akira-lipe");
  await bar.getByLabel("เที่ยวบินขาเข้า HDY").fill("fd3102");
  await bar.getByLabel("วันที่ลงจอด").fill(date);
  await bar.getByLabel("ผู้เดินทาง").selectOption("3");
  await expect(bar).toContainText("฿10,200");
  await bar.getByRole("button", { name: "จองเลย" }).click();

  // W-6: travellers are carried too, and /r/[resort] starts its counter there.
  await expect(page).toHaveURL(new RegExp(`/r/akira-lipe\\?flight=FD3102&date=${date}&pax=3$`));
  await expect(page.getByPlaceholder("FD3102")).toHaveValue("FD3102");
  await expect(page.locator('input[type="date"]')).toHaveValue(date);
  await expect(page.getByText("฿3,400 × 3 ท่าน")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("฿10,200", { exact: true })).toBeVisible();
});

test("W-6: /r/[slug]?pax=4 starts at 4 travellers and the matching total", async ({ page }) => {
  const date = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  await page.goto(`/r/akira-lipe?flight=FD3102&date=${date}&pax=4`);
  const counter = page.getByRole("button", { name: "decrease" }).locator("xpath=..");
  await expect(counter.locator("span")).toHaveText("4", { timeout: 15_000 });
  await expect(page.getByText("฿3,400 × 4 ท่าน")).toBeVisible();
  await expect(page.getByText("฿13,600", { exact: true })).toBeVisible();
});

test("W-6: a bad ?pax= starts at 2 travellers", async ({ page }) => {
  const date = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  await page.goto(`/r/akira-lipe?flight=FD3102&date=${date}&pax=99`);
  await expect(page.getByText("฿3,400 × 2 ท่าน")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("฿6,800", { exact: true })).toBeVisible();
});

test("W-5: the booking bar needs a resort before it leaves the page", async ({ page }) => {
  await page.goto("/");
  const bar = page.getByRole("form", { name: "จองรถ–เรือไปเกาะหลีเป๊ะ" });
  await bar.getByRole("button", { name: "จองเลย" }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await bar.getByLabel("รีสอร์ตที่คุณพัก").evaluate((el: HTMLSelectElement) => el.validity.valueMissing)).toBe(true);
});

test("W-5: home shows partner resorts as photo cards with rating, transfer price and no room price", async ({ page }) => {
  await page.goto("/");
  const cards = page.locator("main a[data-resort-card]");
  expect(await cards.count()).toBeGreaterThanOrEqual(6);
  const akira = page.locator('main a[data-resort-card="akira-lipe"]');
  await expect(akira).toHaveAttribute("href", "/r/akira-lipe");
  await expect(akira.locator("img")).toHaveAttribute("src", /^\/images\/.+\.jpg$/);
  await expect(akira).toContainText(/\d\.\d+\s*\([\d,]+\)/);
  await expect(akira).toContainText("จองรับส่ง ฿3,400 / คน");
  await expect(page.locator("main")).not.toContainText("/ คืน");
});

test("W-5: inner pages open on a photo hero", async ({ page }) => {
  for (const path of ["/how-it-works", "/guarantee", "/for-resorts", "/planner"]) {
    await page.goto(path);
    const hero = page.locator("main section").first().locator("img").first();
    await expect(hero, path).toHaveAttribute("src", /^\/images\/.+\.jpg$/);
    await expect(hero, path).toHaveAttribute("loading", "eager");
    await expect(page.locator("h1"), path).toBeVisible();
  }
});

test("W-4: legacy pages are gone", async ({ page }) => {
  for (const path of ["/search", "/checkout", "/trips", "/flights", "/stays/akira-lipe"]) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(404);
  }
});

/** A booking made straight through the API (resort flow), `days` ahead in Bangkok time. */
async function createBooking(page: Page, days: number) {
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const res = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(days),
      returnDate: ymd(days + 3),
      resortSlug: "akira-lipe",
      contact: { name: "QR Guest", phone: newPhone() },
      passengers: [{ fullName: "QR Guest", idNumber: "AB1234567", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(res.status()).toBe(201);
  return ((await res.json()) as { booking: { code: string } }).booking.code;
}

test("D-1: home hero image loads eagerly (above the fold)", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator('main img[src="/images/hero-lipe.jpg"]');
  await expect(hero).toHaveAttribute("loading", "eager");
  await expect(hero).toHaveAttribute("fetchpriority", "high");
});

test("D-1: a paid ticket shows a QR of the booking code; an unpaid one doesn't", async ({ page }) => {
  const paid = await createBooking(page, 2);
  const pay = await page.request.post(`/api/v1/bookings/${paid}/pay`, { data: { method: "promptpay" } });
  if (pay.status() === 503) {
    // `next start` is production: without PAYMENTS_SANDBOX=1 in the smoke server's env there is no way to
    // pay, so serve the real booking back as confirmed — this test is about the ticket, not payments.
    await page.route(`**/api/v1/bookings/${paid}`, async (route) => {
      const res = await route.fetch();
      const body = (await res.json()) as { booking: { status: string } };
      body.booking.status = "confirmed";
      await route.fulfill({ response: res, json: body });
    });
  } else {
    expect(((await pay.json()) as { status: string }).status).toBe("successful");
  }

  await page.goto(`/booking/${paid}`);
  const qr = page.getByRole("img", { name: `QR ticket ${paid}` });
  await expect(qr).toBeVisible({ timeout: 15_000 });
  const box = await qr.boundingBox();
  expect(box?.width ?? 0).toBeGreaterThanOrEqual(160);
  await expect(page.getByText("แสดง QR นี้ให้ SEATOO Host")).toBeVisible();

  const unpaid = await createBooking(page, 3);
  await page.goto(`/booking/${unpaid}`);
  await expect(page.getByText(unpaid, { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole("img", { name: /QR ticket/ })).toHaveCount(0);
});
