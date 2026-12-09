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

/** R-21: today closes 2 h before landing, so flight checks use tomorrow (Bangkok). */
const tomorrow = () => new Date(Date.now() + 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });

test("eligibility check: FD3102 makes the 13:30 boat", async ({ page }) => {
  await page.goto("/planner");
  await page.locator('input[type="date"]').fill(tomorrow());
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

test("W-4/R-10: planner → Book now → /book prefilled and checked (no resort picker)", async ({ page }) => {
  await page.goto("/planner");
  await expect(page).toHaveTitle("Flight checker · SEATOO");
  expect(await page.locator('input[type="date"]').inputValue()).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  const date = tomorrow();
  await page.locator('input[type="date"]').fill(date);
  await page.getByPlaceholder("FD3102").fill("FD3102");
  await page.getByRole("button", { name: "จองเลย" }).click();

  await expect(page).toHaveURL(new RegExp(`/book\\?flight=FD3102&date=${date}$`));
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

test("W-4/R-10: /r/[slug] redirects to /book and drops a bad ?flight / ?date", async ({ page }) => {
  await page.goto("/r/mali-resort?flight=%3Cx%3E&date=2001-01-01");
  await expect(page).toHaveURL(/\/book$/);
  await expect(page.getByPlaceholder("FD3102")).toHaveValue("");
  // /book starts on its own default date (tomorrow), never the past date from the link.
  await expect(page.locator('input[type="date"]')).not.toHaveValue("2001-01-01");
});

test("W-4/R-10: home page books the transfer or checks a flight — no resort partner links", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/^SEATOO — /);
  await expect(page.locator('main a[href^="/r/"]')).toHaveCount(0);
  await expect(page.locator('main a[href="/planner"]').first()).toBeVisible();
});

test("W-5/W-6/R-10: home booking bar submits to /book with flight, date and travellers", async ({ page }) => {
  const date = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  await page.goto("/");
  const bar = page.getByRole("form", { name: "จองรถ–เรือไปเกาะหลีเป๊ะ" });
  await expect(bar.getByTestId("bar-route")).toContainText("หาดใหญ่ (HDY) → ปากบารา → เกาะหลีเป๊ะ");
  await expect(bar.locator("select#bar-resort")).toHaveCount(0);
  await bar.getByLabel("เที่ยวบินขาเข้า HDY").fill("fd3102");
  await bar.getByLabel("วันที่ลงจอด").fill(date);
  await bar.getByLabel("ผู้เดินทาง").selectOption("3");
  await expect(bar).toContainText("฿10,200");
  await bar.getByRole("button", { name: "จองเลย" }).click();

  // W-6: travellers are carried too, and /book starts its counter there.
  await expect(page).toHaveURL(new RegExp(`/book\\?flight=FD3102&date=${date}&pax=3$`));
  await expect(page.getByPlaceholder("FD3102")).toHaveValue("FD3102");
  await expect(page.locator('input[type="date"]')).toHaveValue(date);
  await expect(page.getByText("฿3,400 × 3 ท่าน")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("฿10,200", { exact: true })).toBeVisible();
});

test("W-6/R-10: an old /r/[slug]?pax=4 link lands on /book at 4 travellers and the matching total", async ({ page }) => {
  const date = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  await page.goto(`/r/akira-lipe?flight=FD3102&date=${date}&pax=4`);
  await expect(page).toHaveURL(new RegExp(`/book\\?flight=FD3102&date=${date}&pax=4$`));
  const counter = page.getByRole("button", { name: "decrease" }).locator("xpath=..");
  await expect(counter.locator("span")).toHaveText("4", { timeout: 15_000 });
  await expect(page.getByText("฿3,400 × 4 ท่าน")).toBeVisible();
  await expect(page.getByText("฿13,600", { exact: true })).toBeVisible();
});

test("W-6: a bad ?pax= starts at 2 travellers", async ({ page }) => {
  const date = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  await page.goto(`/book?flight=FD3102&date=${date}&pax=99`);
  await expect(page.getByText("฿3,400 × 2 ท่าน")).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("฿6,800", { exact: true })).toBeVisible();
});

test("R-10: home shows no partner-resort cards and no borrowed photo for Pak Bara", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main a[data-resort-card]")).toHaveCount(0);
  await expect(page.locator('main a[href^="/r/"]')).toHaveCount(0);
  // dest-koh-kood.jpg is Koh Kood — it must not stand in for Pak Bara pier.
  await expect(page.locator('main img[src="/images/dest-koh-kood.jpg"]')).toHaveCount(0);
});

test("R-6: /order/<unknown> is a 404", async ({ page }) => {
  const res = await page.goto("/order/SO-NOPE0000");
  expect(res?.status()).toBe(404);
  await expect(page.getByText(/SO-NOPE0000/)).toHaveCount(0);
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
  // The same photo is also the flagship HDY ↔ Koh Lipe transfer card further down the page — only the hero is eager.
  const hero = page.getByTestId("home-hero").locator('img[src="/images/hero-lipe.jpg"]');
  await expect(hero).toHaveAttribute("loading", "eager");
  await expect(hero).toHaveAttribute("fetchpriority", "high");
  await expect(page.locator('main img[src="/images/hero-lipe.jpg"][loading="eager"]')).toHaveCount(1);
});

test("L-4: an info-only island (Koh Chang) shows travel info, no waitlist; a soon island keeps the waitlist", async ({ page }) => {
  await page.goto("/explore?route=chang");
  const preview = page.getByTestId("island-preview");
  await expect(preview).toHaveAttribute("data-status", "info");
  await expect(page.getByTestId("island-status-badge")).toHaveText(/ข้อมูลการเดินทาง|Travel info/);
  await expect(preview).toContainText(/เกาะช้าง|Koh Chang/);
  await expect(page.getByTestId("island-waitlist")).toHaveCount(0);
  await expect(preview).not.toContainText(/เร็วๆ นี้|Coming soon/);
  await expect(preview.locator('img[src="/images/dest-koh-kood.jpg"]')).toHaveCount(0);

  await page.goto("/explore?route=tao");
  await expect(page.getByTestId("island-preview")).toHaveAttribute("data-status", "soon");
  await expect(page.getByTestId("island-status-badge")).toHaveText(/เร็วๆ นี้|Soon/);
  await expect(page.getByTestId("island-waitlist")).toBeVisible();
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

test("B-2: the booking form sends the return boat and the ticket shows it", async ({ page }) => {
  const date = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  await page.goto(`/book?flight=FD3102&date=${date}&pax=1`);
  await page.getByRole("button", { name: /ต่อไป: ข้อมูลผู้เดินทาง/ }).click({ timeout: 15_000 });

  const form = page.locator("main form");
  await form.locator('input[autocomplete="name"]').nth(0).fill("Boat Guest");
  await form.locator('input[required][autocomplete="off"]').first().fill("AB1234567");
  await form.locator('input[autocomplete="name"]').nth(1).fill("Boat Guest");
  await form.locator('input[autocomplete="tel"]').fill(newPhone());

  // Optional: "choose later" is the default; each boat names the HDY flights it makes.
  const boats = form.getByRole("radiogroup", { name: "รอบเรือขากลับจากเกาะหลีเป๊ะ" });
  await expect(boats.getByRole("radio", { name: /เลือกทีหลัง/ })).toHaveAttribute("aria-checked", "true");
  const boat1130 = boats.getByRole("radio", { name: /เรือ 11:30/ });
  await expect(boat1130).toContainText("18:05");
  await boat1130.click();
  await expect(boat1130).toHaveAttribute("aria-checked", "true");

  await form.locator('input[type="checkbox"]').check();
  await form.getByRole("button", { name: /ต่อไป: ชำระเงิน/ }).click();

  const link = page.locator('main a[href^="/booking/"]');
  await expect(link).toBeVisible({ timeout: 15_000 });
  const code = (await link.textContent())!.trim();
  await page.goto(`/booking/${code}`);
  await expect(page.getByTestId("return-boat")).toContainText("11:30", { timeout: 15_000 });
});

test("W-13: room details explain the actual arrival contact in Thai and English", async ({ page, baseURL }) => {
  const date = new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const query = `?flight=FD3102&date=${date}&pax=1`;
  const origin = baseURL ?? "http://127.0.0.1:3200";

  for (const sample of [
    { lang: "th", path: "/book", hint: /ทีม SEATOO Ops ใช้ข้อมูลนี้ประสานการรับเมื่อถึงเกาะ/ },
    { lang: "en", path: "/book", hint: /The SEATOO Ops team uses this information to coordinate your arrival/ },
  ]) {
    await page.context().addCookies([{ name: "lang", value: sample.lang, url: origin }]);
    await page.goto(`${sample.path}${query}`);
    await page.getByRole("button", { name: /ต่อไป: ข้อมูลผู้เดินทาง|Next: traveller details/ }).click();
    await expect(page.locator("main form")).toContainText(sample.hint);
  }
});

test("B-2: choose later, then set the return boat on the ticket with the contact phone", async ({ page }) => {
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const phone = newPhone(); // 08xxxxxxxx
  const res = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(5),
      returnDate: ymd(8),
      resortSlug: "akira-lipe",
      contact: { name: "Later Guest", phone },
      passengers: [{ fullName: "Later Guest", idNumber: "AB1234567", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(res.status()).toBe(201);
  const code = ((await res.json()) as { booking: { code: string } }).booking.code;

  await page.goto(`/booking/${code}`);
  await expect(page.getByTestId("return-boat")).toContainText("ยังไม่ได้เลือก", { timeout: 15_000 });
  const card = page.locator("[data-return-boat-card]");
  const phoneInput = card.locator('input[type="tel"]');
  await expect(phoneInput).toHaveValue("");
  await card.getByRole("radio", { name: /เรือ 13:30/ }).click();

  // Wrong phone → phone_mismatch, nothing saved.
  await phoneInput.fill("+66 99 999 9999");
  await card.getByRole("button", { name: "บันทึก", exact: true }).click();
  await expect(card.getByRole("alert")).toHaveText("เบอร์โทรนี้ไม่ตรงกับการจองนี้");
  await expect(page.getByTestId("return-boat")).toContainText("ยังไม่ได้เลือก");

  // Same phone in +66 format → saved, ticket updates in place.
  await phoneInput.fill(`+66 ${phone.slice(1, 3)} ${phone.slice(3, 6)} ${phone.slice(6)}`);
  await card.getByRole("button", { name: "บันทึก", exact: true }).click();
  await expect(page.getByTestId("return-boat")).toContainText("13:30");
  await expect(card).toContainText("คุณเลือกเรือ 13:30 แล้ว");
  await page.reload();
  await expect(page.getByTestId("return-boat")).toContainText("13:30", { timeout: 15_000 });
});

test("P-18: a guest checked in on Koh Lipe picks the boat home on the ticket", async ({ page, request }) => {
  const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const phone = newPhone();
  // R-21: a booking for today closes 2 h before the flight lands, so book tomorrow → back in 2 days, and
  // serve the ticket with "going home tomorrow" below (the API decides nothing from the date on this screen).
  const res = await request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(1),
      returnDate: ymd(2),
      resortSlug: "akira-lipe",
      contact: { name: "Island Guest", phone },
      passengers: [{ fullName: "Island Guest", idNumber: "AB1234567", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(res.status()).toBe(201);
  const code = ((await res.json()) as { booking: { code: string } }).booking.code;
  const pay = await request.post(`/api/v1/bookings/${code}/pay`, { data: { method: "promptpay" } });
  expect(((await pay.json()) as { status: string }).status).toBe("successful");

  // The seeded SEATOO Host checks the guest in at the beach → completed.
  await request.post("/api/v1/auth/otp", { data: { phone: "0748821900" } });
  const auth = await request.post("/api/v1/auth/verify", { data: { phone: "0748821900", otp: "123456", client: "app" } });
  expect(auth.ok()).toBeTruthy();
  const { token } = (await auth.json()) as { token: string };
  const checkIn = await request.post(`/api/v1/ops/bookings/${code}/check-in`, {
    headers: { Authorization: `Bearer ${token}` },
    data: { point: "beach" },
  });
  expect(checkIn.ok()).toBeTruthy();
  expect(((await checkIn.json()) as { booking: { status: string } }).booking.status).toBe("completed");

  // Going home tomorrow without a boat → the card comes first, above the ticket.
  await page.route(`**/api/v1/bookings/${code}`, async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    const r = await route.fetch();
    const body = (await r.json()) as { booking: { returnDate: string } };
    body.booking.returnDate = ymd(1);
    await route.fulfill({ response: r, json: body });
  });
  await page.goto(`/booking/${code}`);
  const card = page.locator("[data-return-boat-card]");
  await expect(card).toBeVisible({ timeout: 15_000 });
  const cardTop = (await card.boundingBox())!.y;
  const codeTop = (await page.getByText(code, { exact: true }).boundingBox())!.y;
  expect(cardTop).toBeLessThan(codeTop);
  // Completed: the QR stays, no pay form.
  await expect(page.getByRole("img", { name: `QR ticket ${code}` })).toBeVisible();
  await expect(page.getByText("ชำระเงินเพื่อยืนยันการจอง")).toHaveCount(0);

  await card.getByRole("radio", { name: /เรือ 11:30/ }).click();
  await card.locator('input[type="tel"]').fill(phone);
  await card.getByRole("button", { name: "บันทึก", exact: true }).click();
  await expect(page.getByTestId("return-boat")).toContainText("11:30");
  await expect(card).toContainText("คุณเลือกเรือ 11:30 แล้ว");
});

test("brand kit page shows the mark, palette and route graphic (D-5)", async ({ page }) => {
  const res = await page.goto("/brand");
  expect(res?.ok()).toBeTruthy();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  const marks = page.getByTestId("brand-marks");
  await expect(marks.locator('svg[viewBox="0 0 100 100"]')).toHaveCount(3);
  await expect(marks.locator('a[href="/brand/seatoo-mark.svg"]')).toBeVisible();
  const download = await page.request.get("/brand/seatoo-mark-dark.svg");
  expect(download.ok()).toBeTruthy();
  await expect(page.getByTestId("brand-palette").getByText("#072a3e")).toBeVisible();
  await expect(page.getByTestId("route-graphic")).toHaveCount(2);
  await expect(page.getByTestId("route-graphic").first()).toHaveAttribute("aria-label", /หาดใหญ่/);
});

test("W-7: robots.txt and sitemap.xml are served", async ({ request }) => {
  const robots = await request.get("/robots.txt");
  expect(robots.status()).toBe(200);
  const txt = await robots.text();
  for (const path of ["/dashboard", "/account", "/booking/", "/api/", "/login", "/register"]) {
    expect(txt).toContain(`Disallow: ${path}\n`);
  }
  expect(txt).toContain("Allow: /register/partner");
  expect(txt).toMatch(/Sitemap: https?:\/\/\S+\/sitemap\.xml/);

  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.status()).toBe(200);
  const xml = await sitemap.text();
  expect(xml).toContain("<urlset");
  expect(xml).toMatch(/<loc>https?:\/\/[^<]+\/planner<\/loc>/);
  expect(xml).toMatch(/<loc>https?:\/\/[^<]+\/journal\/[^<]+<\/loc>/);
  expect(xml).not.toMatch(/<loc>[^<]*\/(brand|booking|r|login|account)(\/[^<]*)?<\/loc>/);
});

test("W-7: an unknown booking code is a real 404", async ({ page }) => {
  const res = await page.goto("/booking/NOPE-0000");
  expect(res?.status()).toBe(404);
});

test("W-8: the ticket offers card + PromptPay on Stripe; sandbox pay marks the booking paid", async ({ page }) => {
  const code = await createBooking(page, 4);
  await page.goto(`/booking/${code}`);
  const card = page.locator('button[data-pay-method="card"]');
  await expect(card).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('button[data-pay-method="promptpay"]')).toBeVisible();
  await expect(page.getByText(/หน้าที่ปลอดภัยของ Stripe/)).toBeVisible();
  // No card form on our site any more.
  await expect(page.locator('input[autocomplete="cc-number"]')).toHaveCount(0);

  await card.click();
  // Sandbox (smoke server): the API confirms at once and the ticket reloads with its QR.
  await expect(page.getByRole("img", { name: `QR ticket ${code}` })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText("ชำระเงินเพื่อยืนยันการจอง")).toHaveCount(0);
});

test("W-8: live pay sends the browser to Stripe's checkoutUrl", async ({ page }) => {
  const code = await createBooking(page, 5);
  const checkoutUrl = "https://checkout.stripe.com/c/pay/cs_test_w8";
  await page.route(`**/api/v1/bookings/${code}/pay`, (route) =>
    route.fulfill({ json: { status: "pending", checkoutUrl, failureMessage: null } }),
  );
  await page.route("https://checkout.stripe.com/**", (route) => route.fulfill({ contentType: "text/html", body: "<h1>Stripe</h1>" }));

  await page.goto(`/booking/${code}`);
  const promptpay = page.locator('button[data-pay-method="promptpay"]');
  await expect(promptpay).toBeVisible({ timeout: 15_000 });
  const sent = page.waitForRequest((r) => r.url().endsWith(`/api/v1/bookings/${code}/pay`));
  await promptpay.click();
  expect((await sent).postDataJSON()).toEqual({ method: "promptpay" });
  await expect(page).toHaveURL(checkoutUrl);
});

test("V-3: journal shows the sea categories and every article ends at the planner", async ({ page }) => {
  await page.goto("/journal");
  for (const label of ["เกาะ & หาด", "ดำน้ำ", "กิจกรรมทางน้ำ", "อาหาร", "การเดินทาง", "วางแผนทริป"]) {
    await expect(page.getByRole("button", { name: label, exact: true })).toBeVisible();
  }
  await expect(page.getByText(/Hong Move/i)).toHaveCount(0);

  const res = await page.goto("/journal/islands-around-koh-lipe-adang-rawi-hin-ngam");
  expect(res?.ok()).toBeTruthy();
  await expect(page.locator("h1")).toContainText("อาดัง");
  await expect(page.locator('a[href="/planner"]').last()).toBeVisible();

  const gone = await page.goto("/journal/hong-move-ev-airport-taxi-hat-yai-to-pak-bara");
  expect(gone?.status()).toBe(404);
});
