import { expect, test } from "@playwright/test";

/**
 * SEATOO v10.1 End-to-End Smoke Suite (updated for GL-1/GL-2/GL-3 and R-1, 2026-12-09):
 * - R-1: the core HDY → Pak Bara → Koh Lipe transfer is booked only on /book (never the Trip Cart);
 *   POST /api/v1/orders with a transfer → 409 use_booking_flow
 * - Everything else is "Ask on WhatsApp" until a partner is signed
 * - Transfer Search Widget + Multi-Currency Switcher
 * - Resort iCal Room Sync (.ics)
 *
 * The old cart → QR Wallet → review → captain magic-link flow is gone from this suite: with the transfer out of the
 * cart there is no bookable cart item left (BOOKABLE_SLUGS has no override in the test DB). Bring it back once a
 * stay or sea trip is signed.
 */
test("R-1: /transfers and the transfer PDP send guests to /book, never the cart", async ({ page }) => {
  await page.goto("/transfers");
  await expect(page.getByText(/ค้นหาตั๋วรถ–เรือ|Point-to-Point Transfer Search/)).toBeVisible();
  await expect(page.getByRole("button", { name: /เพิ่มลงตะกร้า|Add to Cart/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /เที่ยวเดียว|One-way/ })).toHaveCount(0);
  const bookLink = page.getByTestId("transfer-book-link");
  await expect(bookLink).toHaveCount(1);
  await expect(bookLink).toHaveAttribute("href", /^\/book\?date=\d{4}-\d{2}-\d{2}&pax=2$/);

  // Transfer PDP: display currency still works; the only CTA is the /book link
  await page.goto("/item/hdy-lipe-roundtrip");
  const currencySelect = page.getByLabel(/สกุลเงินที่แสดง|Display currency/);
  await currencySelect.selectOption("USD");
  await expect(page.locator("main")).toContainText("≈ $");
  await currencySelect.selectOption("THB");
  await expect(page.getByTestId("item-enquire-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /เพิ่มลงตะกร้าทริป|Add to Trip Cart/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /ไปหน้าชำระเงิน|Instant Checkout/ })).toHaveCount(0);
  const pdpBook = page.getByTestId("item-book-transfer");
  await expect(pdpBook).toHaveAttribute("href", /^\/book\?date=\d{4}-\d{2}-\d{2}&pax=2$/);
  await pdpBook.click();
  await page.waitForURL(/\/book\?/);
});

test("R-1: the orders API refuses the transfer with 409 use_booking_flow", async ({ request }) => {
  const res = await request.post("/api/v1/orders", {
    data: {
      items: [{ itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2030-01-15", pax: 2 }],
      contact: { name: "E2E Guest", phone: "0812345678" },
    },
  });
  expect(res.status()).toBe(409);
  const body = await res.json();
  expect(body.error).toBe("use_booking_flow");
  expect(body.notBookable).toEqual(["hdy-lipe-roundtrip"]);
});

test("R-1: an old cart with the transfer points to /book and offers no checkout", async ({ page }) => {
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "seatoo_trip_cart_v1",
      JSON.stringify([{ id: "old-transfer", itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2030-01-15", pax: 3 }]),
    );
  });
  await page.goto("/cart");
  const notice = page.getByTestId("cart-use-booking-flow");
  await expect(notice).toBeVisible();
  await expect(notice.getByRole("link", { name: /จองที่หน้าจอง|Book on the booking page/ })).toHaveAttribute(
    "href",
    "/book?date=2030-01-15&pax=3",
  );
  await expect(page.getByRole("button", { name: /ชำระเงิน .* และออก QR ทันที|Pay .* & Issue QR Wallet/ })).toHaveCount(0);
  await expect(page.locator("main").getByText(/Seamless Arrival Guarantee/)).toHaveCount(0);
  await notice.getByRole("button", { name: /ลบ|Remove/ }).click();
  await expect(page.getByTestId("cart-use-booking-flow")).toHaveCount(0);
});

test("v10.1 Resort iCal Room Sync feed is valid RFC 5545", async ({ request }) => {
  const icalRes = await request.get("/api/v1/ical/idyllic-concept");
  expect(icalRes.status()).toBe(200);
  const icalText = await icalRes.text();
  expect(icalText).toContain("BEGIN:VCALENDAR");
  expect(icalText).toContain("END:VCALENDAR");
});

test("GL-2: /explore snorkel card is enquire-only (WhatsApp, no add-to-cart, no stars)", async ({ page }) => {
  await page.goto("/explore?kind=activity");
  const card = page.locator('[data-catalog-card="lipe-4-island-inner-snorkel"]');
  await expect(card).toBeVisible();
  const wa = card.getByTestId("enquire-whatsapp");
  await expect(wa).toBeVisible();
  await expect(wa).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
  await expect(card.getByRole("button", { name: /เพิ่มลงตะกร้า|Add to (Trip )?Cart/ })).toHaveCount(0);
  await expect(card.locator("svg.fill-amber-400")).toHaveCount(0);

  // The snorkel PDP: enquire card instead of the booking card
  await page.goto("/item/lipe-4-island-inner-snorkel");
  await expect(page.getByTestId("item-enquire-card")).toBeVisible();
  await expect(page.getByTestId("item-enquire-card").getByTestId("enquire-whatsapp")).toBeVisible();
  await expect(page.getByRole("button", { name: /เพิ่มลงตะกร้าทริป|Add to Trip Cart/ })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /ไปหน้าชำระเงิน|Instant Checkout/ })).toHaveCount(0);
});

test("GL-2: an old cart with a sea trip flags it, keeps it out of the payment and lets the guest remove it", async ({ page }) => {
  // Seed the saved cart before any app script runs (setting it after load races the cart provider's own save).
  await page.addInitScript(() => {
    window.localStorage.setItem(
      "seatoo_trip_cart_v1",
      JSON.stringify([{ id: "old-snorkel", itemSlug: "lipe-4-island-inner-snorkel", optionId: "join-in", date: "2030-01-16", pax: 2 }]),
    );
  });
  await page.goto("/cart");
  const notice = page.getByTestId("cart-not-bookable");
  await expect(notice).toBeVisible();
  await expect(notice.getByTestId("enquire-whatsapp")).toBeVisible();
  await expect(page.getByRole("button", { name: /ชำระเงิน .* และออก QR ทันที|Pay .* & Issue QR Wallet/ })).toHaveCount(0);
  await notice.getByRole("button", { name: /ลบ|Remove/ }).click();
  await expect(page.getByTestId("cart-not-bookable")).toHaveCount(0);
});

test("GL-2: the orders API refuses a non-bookable item with 409", async ({ request }) => {
  const res = await request.post("/api/v1/orders", {
    data: {
      items: [{ itemSlug: "lipe-4-island-inner-snorkel", optionId: "join-in", date: "2030-01-16", pax: 2 }],
      contact: { name: "E2E Guest", phone: "0812345678" },
    },
  });
  expect(res.status()).toBe(409);
  const body = await res.json();
  expect(body.error).toBe("item_not_bookable");
  expect(body.notBookable).toEqual(["lipe-4-island-inner-snorkel"]);
});

test("v10.1 Contextual White-Label on /r/[resort] hides competitor hotels while offering sea activities", async ({ page }) => {
  await page.goto("/r/idyllic-concept");
  await expect(page.getByText(/กิจกรรมแนะนำระหว่างพักที่|SEA EXPERIENCES FROM/)).toBeVisible();
  await expect(page.getByRole("link", { name: /ทริปดำน้ำ 4 เกาะโซนใน|4-Island Inner Reef Snorkel/ })).toBeVisible();
  // Zero competitor resort links inside the white-label add-on section
  await expect(page.locator('a[href="/item/stay-akira-lipe"]')).toHaveCount(0);
});
