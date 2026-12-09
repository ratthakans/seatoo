import { expect, test, type Page } from "@playwright/test";

/**
 * Wave A (R-18 / R-21 / R-22 / R-23) on the website. The site defaults to Thai.
 * R-18: the booking code is on the QR, so it is not a secret — full details and guest actions need the guest key
 * (kept by this browser, or `?k=` from the guest's own WhatsApp / email link) or the phone the guest types.
 */

const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
const newPhone = () => `08${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;

/** Each test books its own date so the per-flight seat quota never fills up. */
async function apiBooking(page: Page, days: number, name = "Somchai Jaidee") {
  const res = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(days),
      returnDate: ymd(days + 3),
      contact: { name, phone: newPhone() },
      passengers: [{ fullName: name, idNumber: "AB1234567", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(res.status()).toBe(201);
  const body = (await res.json()) as { booking: { code: string }; guestKey: string };
  expect(body.guestKey).toBeTruthy();
  return { code: body.booking.code, key: body.guestKey };
}

test("R-18: the code alone shows a masked ticket and asks for the phone before changing the boat", async ({ page }) => {
  const { code } = await apiBooking(page, 11);
  await page.goto(`/booking/${code}`);
  await expect(page.getByText(code, { exact: true })).toBeVisible({ timeout: 15_000 });
  // A2: guests reach this page from the WhatsApp link, so no "open the WhatsApp link" — sign in or type the phone.
  await expect(page.getByTestId("ticket-masked")).toContainText("เพื่อความเป็นส่วนตัว");
  await expect(page.getByTestId("ticket-masked")).not.toContainText("WhatsApp");
  await expect(page.getByTestId("ticket-phone-form").locator('input[type="tel"]')).toBeVisible();
  await expect(page.locator("main")).not.toContainText("Somchai Jaidee");
  const card = page.locator("[data-return-boat-card]");
  await expect(card.locator('input[type="tel"]')).toBeVisible();
});

test("R-18: ?k= unlocks the ticket, leaves the address bar, and the return boat is saved with the key", async ({ page }) => {
  const { code, key } = await apiBooking(page, 12);
  await page.goto(`/booking/${code}?k=${key}`);
  await expect(page.getByText(code, { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(new RegExp(`/booking/${code}$`));
  await expect(page.getByTestId("ticket-masked")).toHaveCount(0);
  await expect(page.locator("main")).toContainText("Somchai Jaidee");

  const card = page.locator("[data-return-boat-card]");
  await expect(card.locator('input[type="tel"]')).toHaveCount(0);
  await card.getByRole("radio", { name: /เรือ 13:30/ }).click();
  const sent = page.waitForRequest((r) => r.url().endsWith(`/api/v1/bookings/${code}/return-boat`));
  await card.getByRole("button", { name: "บันทึก", exact: true }).click();
  const body = (await sent).postDataJSON() as { key?: string; phone?: string };
  expect(body.key).toBe(key);
  expect(body.phone).toBeUndefined();
  await expect(page.getByTestId("return-boat")).toContainText("13:30");

  // The key stays in this browser: a plain reload still opens the full ticket.
  await page.reload();
  await expect(page.locator("main")).toContainText("Somchai Jaidee", { timeout: 15_000 });
});

test("R-18: 'can't find driver' sends the key, never the phone from the ticket", async ({ page }) => {
  const { code, key } = await apiBooking(page, 13, "Driver Guest");
  await page.route(`**/api/v1/bookings/${code}`, async (route) => {
    const r = await route.fetch();
    const body = (await r.json()) as { booking: Record<string, unknown> };
    body.booking.status = "confirmed";
    body.booking.dispatch = {
      driverName: "Test Driver",
      vanPlate: "กข 1234",
      vanTime: "08:30",
      pickupPoint: "Gate 4",
      status: "assigned",
    };
    await route.fulfill({ response: r, json: body });
  });
  await page.route(`**/api/v1/bookings/${code}/gate-feedback`, (route) =>
    route.fulfill({ status: 403, json: { error: "phone_mismatch" } }),
  );

  await page.goto(`/booking/${code}?k=${key}`);
  const dispatch = page.getByTestId("auto-dispatch-card");
  await expect(dispatch).toBeVisible({ timeout: 15_000 });
  await expect(dispatch.locator('input[type="tel"]')).toHaveCount(0);
  const sent = page.waitForRequest((r) => r.url().endsWith(`/api/v1/bookings/${code}/gate-feedback`));
  await dispatch.getByRole("button", { name: "ยังไม่เจอคนขับ" }).click();
  const body = (await sent).postDataJSON() as { key?: string; phone?: string; feedback: string };
  expect(body).toEqual({ feedback: "needs_help", key });
});

test("R-18: too many look-ups → the ticket says so in the guest's words", async ({ page }) => {
  await page.route("**/api/v1/bookings/*", (route) =>
    route.request().method() === "GET" ? route.fulfill({ status: 429, json: { error: "rate_limited" } }) : route.fallback(),
  );
  const { code } = await apiBooking(page, 14);
  await page.goto(`/booking/${code}`);
  await expect(page.getByText(/ลองบ่อยเกินไปจากเครือข่ายนี้/)).toBeVisible({ timeout: 15_000 });
});

test("R-22: refund due, pay deadline and an open Stripe page are explained", async ({ page }) => {
  const { code, key } = await apiBooking(page, 15);
  await page.goto(`/booking/${code}?k=${key}`);
  // Unpaid: the hold countdown sits above the pay buttons.
  await expect(page.getByTestId("hold-countdown")).toContainText(/ชำระเงินภายใน \d+:\d{2}/, { timeout: 15_000 });

  await page.route(`**/api/v1/bookings/${code}/pay`, (route) =>
    route.fulfill({ json: { status: "failed", checkoutUrl: null, failureMessage: "previous_checkout_open" } }),
  );
  await page.locator('button[data-pay-method="promptpay"]').click();
  await expect(page.locator("main").getByRole("alert")).toHaveText("ยังมีหน้าจ่ายเงินของการจองนี้เปิดอยู่ จ่ายให้เสร็จหรือปิดหน้านั้นก่อน แล้วลองใหม่");

  await page.route(`**/api/v1/bookings/${code}`, async (route) => {
    const r = await route.fetch();
    const body = (await r.json()) as { booking: Record<string, unknown> };
    body.booking.status = "confirmed";
    body.booking.holdExpiresAt = undefined;
    body.booking.payment = { method: "card", paidAt: new Date().toISOString(), refundDue: true };
    await route.fulfill({ response: r, json: body });
  });
  await page.reload();
  await expect(page.getByTestId("refund-due")).toContainText("ทีม SEATOO จะติดต่อคุณ", { timeout: 15_000 });
});

test("R-21/R-23: a flight too late for today can't be picked; the booking POST carries one Idempotency-Key", async ({ page }) => {
  await page.route(/\/api\/v1\/eligibility\?flight=/, async (route) => {
    const r = await route.fetch();
    const body = (await r.json()) as Record<string, unknown>;
    body.tooLateToday = true;
    await route.fulfill({ response: r, json: body });
  });
  await page.goto(`/book?flight=FD3102&date=${ymd(0)}&pax=1`);
  await expect(page.getByTestId("too-late-today")).toContainText("เลือกวันถัดไป", { timeout: 15_000 });
  await expect(page.getByRole("button", { name: /ต่อไป: ข้อมูลผู้เดินทาง/ })).toHaveCount(0);
  await page.unroute(/\/api\/v1\/eligibility\?flight=/);

  // "Change to tomorrow" → the same flight can be booked.
  await page.getByTestId("too-late-today").getByRole("button", { name: "เปลี่ยนเป็นพรุ่งนี้" }).click();
  await expect(page.locator('input[type="date"]')).toHaveValue(ymd(1));
  await page.getByRole("button", { name: /ต่อไป: ข้อมูลผู้เดินทาง/ }).click({ timeout: 15_000 });

  const form = page.locator("main form");
  await form.locator('input[autocomplete="name"]').nth(0).fill("Idem Guest");
  await form.locator('input[required][autocomplete="off"]').first().fill("AB1234567");
  await form.locator('input[autocomplete="name"]').nth(1).fill("Idem Guest");
  await form.locator('input[autocomplete="tel"]').fill(newPhone());
  await form.locator('input[type="checkbox"]').check();

  // First try: the network "drops" after the server would have answered → the retry must reuse the key.
  const keys: string[] = [];
  let failOnce = true;
  await page.route("**/api/v1/bookings", async (route) => {
    keys.push(route.request().headers()["idempotency-key"] ?? "");
    if (failOnce) {
      failOnce = false;
      return route.abort("failed");
    }
    return route.fallback();
  });
  await form.getByRole("button", { name: /ต่อไป: ชำระเงิน/ }).click();
  await expect(form.getByRole("alert")).toBeVisible();
  await form.getByRole("button", { name: /ต่อไป: ชำระเงิน/ }).click();

  const link = page.locator('main a[href^="/booking/"]');
  await expect(link).toBeVisible({ timeout: 15_000 });
  expect(keys).toHaveLength(2);
  expect(keys[0]).toMatch(/^[\w-]{16,}$/);
  expect(keys[1]).toBe(keys[0]);
  await expect(page.getByTestId("hold-countdown")).toBeVisible();

  // Booked in this browser → the ticket opens in full (the key was saved with the code).
  const code = (await link.textContent())!.trim();
  await page.goto(`/booking/${code}`);
  await expect(page.locator("main")).toContainText("Idem Guest", { timeout: 15_000 });
  await expect(page.getByTestId("ticket-masked")).toHaveCount(0);
});

test("A2: masked ticket — 'can't find driver' sends only the code (no phone); the result is a status", async ({ page }) => {
  const { code } = await apiBooking(page, 16, "Masked Guest");
  await page.route(`**/api/v1/bookings/${code}`, async (route) => {
    const r = await route.fetch();
    const body = (await r.json()) as { booking: Record<string, unknown> };
    body.booking.status = "confirmed";
    // The masked view has no driver name / plate.
    body.booking.dispatch = { vanTime: "08:30", pickupPoint: "Gate 4", status: "assigned" };
    await route.fulfill({ response: r, json: body });
  });
  await page.route(`**/api/v1/bookings/${code}/gate-feedback`, (route) =>
    route.fulfill({ json: { booking: { code }, opsNotified: true, alreadyAlerted: false } }),
  );

  await page.goto(`/booking/${code}`);
  const dispatch = page.getByTestId("auto-dispatch-card");
  await expect(dispatch).toBeVisible({ timeout: 15_000 });
  await expect(dispatch.locator('input[type="tel"]')).toHaveCount(0);
  await expect(dispatch).toContainText("08:30");
  const sent = page.waitForRequest((r) => r.url().endsWith(`/api/v1/bookings/${code}/gate-feedback`));
  await dispatch.getByRole("button", { name: "ยังไม่เจอคนขับ" }).click();
  expect((await sent).postDataJSON()).toEqual({ feedback: "needs_help" });
  await expect(dispatch.getByRole("status")).toContainText("แจ้งทีมปฏิบัติการด่วนแล้ว");

  // "Met my driver" needs proof: without a phone it asks first (an alert), with the typed phone it sends it.
  await dispatch.getByRole("button", { name: "เจอคนขับแล้ว" }).click();
  await expect(dispatch.getByRole("alert")).toContainText("กรอกเบอร์โทรที่ใช้จอง");
  await page.getByTestId("ticket-phone-form").locator('input[type="tel"]').fill("0812345678");
  await page.getByTestId("ticket-phone-form").getByRole("button", { name: "ใช้เบอร์นี้" }).click();
  const met = page.waitForRequest((r) => r.url().endsWith(`/api/v1/bookings/${code}/gate-feedback`));
  await dispatch.getByRole("button", { name: "เจอคนขับแล้ว" }).click();
  expect((await met).postDataJSON()).toEqual({ feedback: "met_driver", phone: "0812345678" });
});

test("A2: the refund card tells 'paid twice' from 'too late for today'", async ({ page }) => {
  const { code, key } = await apiBooking(page, 17);
  let reason: "duplicate" | "too_late_today" = "duplicate";
  await page.route(`**/api/v1/bookings/${code}`, async (route) => {
    const r = await route.fetch();
    const body = (await r.json()) as { booking: Record<string, unknown> };
    body.booking.holdExpiresAt = undefined;
    body.booking.holdSecondsLeft = undefined;
    body.booking.status = reason === "duplicate" ? "confirmed" : "cancelled";
    if (reason === "too_late_today") body.booking.cancelReason = "too_late_today";
    body.booking.payment = { method: "card", paidAt: new Date().toISOString(), refundDue: true, refundReason: reason, refundDueThb: 3400 };
    await route.fulfill({ response: r, json: body });
  });
  await page.goto(`/booking/${code}?k=${key}`);
  await expect(page.getByTestId("refund-due")).toContainText("ทริปของคุณยังอยู่ตามเดิม", { timeout: 15_000 });
  await expect(page.getByTestId("refund-due")).toContainText("฿3,400");

  reason = "too_late_today";
  await page.reload();
  await expect(page.getByTestId("refund-due")).toContainText("การจองนี้ถูกยกเลิก", { timeout: 15_000 });
  await expect(page.getByTestId("refund-due")).toContainText("จัดรถตู้ของวันนี้");
});

test("A2: the countdown follows the server's holdSecondsLeft, and owner_only explains how to prove it's you", async ({ page }) => {
  const { code } = await apiBooking(page, 18);
  await page.route(`**/api/v1/bookings/${code}`, async (route) => {
    const r = await route.fetch();
    const body = (await r.json()) as { booking: Record<string, unknown> };
    // The phone's clock is not trusted: a far-away holdExpiresAt must not matter.
    body.booking.holdExpiresAt = new Date(Date.now() + 5 * 3600_000).toISOString();
    body.booking.holdSecondsLeft = 600;
    await route.fulfill({ response: r, json: body });
  });
  await page.route(`**/api/v1/bookings/${code}/pay`, (route) => route.fulfill({ status: 403, json: { error: "owner_only" } }));

  await page.goto(`/booking/${code}`);
  await expect(page.getByTestId("hold-countdown")).toContainText(/ชำระเงินภายใน (10:00|9:5\d)/, { timeout: 15_000 });

  await page.locator('button[data-pay-method="promptpay"]').click();
  const alert = page.locator("main").getByRole("alert");
  await expect(alert).toContainText("เปิดลิงก์จาก WhatsApp หรืออีเมลของคุณ (หรือเข้าสู่ระบบ) เพื่อเปลี่ยนวิธีชำระเงิน");
  await expect(alert.getByRole("link", { name: "เข้าสู่ระบบด้วยเบอร์ที่ใช้จอง" })).toHaveAttribute("href", `/login?next=%2Fbooking%2F${code}`);
});

test("A2: pay_in_progress keeps the pay buttons off for a moment, then lets the guest retry", async ({ page }) => {
  const { code, key } = await apiBooking(page, 19);
  await page.route(`**/api/v1/bookings/${code}/pay`, (route) => route.fulfill({ status: 409, json: { error: "pay_in_progress" } }));
  await page.goto(`/booking/${code}?k=${key}`);
  const card = page.locator('button[data-pay-method="card"]');
  await expect(card).toBeVisible({ timeout: 15_000 });
  const sent = page.waitForRequest((r) => r.url().endsWith(`/api/v1/bookings/${code}/pay`));
  await card.click();
  // A2: the guest key goes with /pay.
  expect((await sent).headers()["x-booking-key"]).toBe(key);
  await expect(page.locator("main").getByRole("alert")).toContainText("กำลังเตรียมหน้าชำระเงิน");
  await expect(card).toBeDisabled();
  await expect(card).toBeEnabled({ timeout: 6_000 });
});

test("W-4: /book?island= — a closed island gets a note, Koh Lipe gets the form with the date filled in", async ({ page }) => {
  await page.goto("/book?island=phangan");
  const note = page.getByTestId("book-island-note");
  await expect(note).toContainText("ยังไม่เปิดจอง");
  await expect(note.locator('a[href="/islands/phangan"]')).toBeVisible();
  await expect(page.locator('input[type="date"]')).toHaveCount(0);

  const date = ymd(9);
  await page.goto(`/book?island=lipe&date=${date}`);
  await expect(page.getByTestId("book-island-note")).toHaveCount(0);
  await expect(page.locator('input[type="date"]')).toHaveValue(date);
});
