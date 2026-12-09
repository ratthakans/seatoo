import { expect, test } from "@playwright/test";

/**
 * SEATOO v10.1 End-to-End Smoke Suite (updated for GL-1/GL-2/GL-3, 2026-12-09):
 * - Only the core HDY → Pak Bara → Koh Lipe round trip is bookable; everything else is "Ask on WhatsApp"
 * - Transfer Search Widget + Multi-Currency Switcher
 * - Unified Trip Cart (/cart): 1-Checkout, points earned only (no redemption), no bundle upsell
 * - Color-Coded Offline QR Wallet (/order/[code]) + Tomorrow's Briefing + Verified Review (+100 pts)
 * - Captain LINE Magic Link (/operator/run/[token]) + Resort iCal Room Sync (.ics)
 */
test("v10.1 full flow: core transfer → Trip Cart → QR Wallet → Review → Captain Magic Link", async ({ page, request }) => {
  // 1. Add the core transfer via /transfers Point-to-Point Transfer Search Widget (the only "Add to Cart" there)
  await page.goto("/transfers");
  await expect(page.getByText(/ค้นหาตั๋วรถ–เรือ|Point-to-Point Transfer Search/)).toBeVisible();
  await expect(page.getByRole("button", { name: /เพิ่มลงตะกร้า|Add to Cart/ })).toHaveCount(1);
  await page.getByRole("button", { name: /เพิ่มลงตะกร้า|Add to Cart/ }).click();

  // 2. Display currency switch still works on the core transfer PDP
  await page.goto("/item/hdy-lipe-roundtrip");
  const currencySelect = page.getByLabel(/สกุลเงินที่แสดง|Display currency/);
  await currencySelect.selectOption("USD");
  await expect(page.locator("main")).toContainText("≈ $");
  await currencySelect.selectOption("THB");
  await expect(page.getByRole("button", { name: /เพิ่มลงตะกร้าทริป|Add to Trip Cart/ })).toBeVisible();

  // 3. Trip Cart: no points redemption control, no bundle upsell (no stay/sea trip is bookable yet)
  await page.goto("/cart");
  await expect(page.getByText(/คะแนนที่จะได้รับจากทริปนี้|SEATOO Points earned/)).toBeVisible();
  await expect(page.getByText(/ใช้คะแนน SEATOO Points|Redeem SEATOO Points/)).toHaveCount(0);
  await expect(page.getByText(/Trip Bundle|Bundle Savings|Bundle Discount/)).toHaveCount(0);

  // 4. Single Checkout (Sandbox PromptPay) → issues Color-Coded Offline QR Wallet
  await page.getByPlaceholder(/ณัฐพล|Alex Chen/).fill("Nattapol E2E");
  await page.getByPlaceholder("0812345678").fill("0812345678");
  await page.getByRole("button", { name: /ชำระเงิน .* และออก QR ทันที|Pay .* & Issue QR Wallet/ }).click();

  await page.waitForURL(/\/order\/SO-[A-Z0-9]+/, { timeout: 15_000 });
  const orderCode = page.url().split("/order/")[1]!;
  await expect(page.getByText(/Tomorrow's Briefing/)).toBeVisible();
  await expect(page.getByText(/NAVY PASS/)).toBeVisible();
  await expect(page.getByText(/TEAL PASS/)).toHaveCount(0);

  // 5. Submit Verified Post-Trip Review (+100 SEATOO Points)
  await page
    .getByPlaceholder(/รีวิวทริปนี้|Share a post-trip review/)
    .first()
    .fill("Super smooth transfer and crystal clear coral!");
  await page
    .getByRole("button", { name: /ส่งรีวิว|Submit \(\+100 pts\)/ })
    .first()
    .click();
  await expect(page.getByText(/\+100 SEATOO Points/).first()).toBeVisible({ timeout: 10_000 });

  // 6. Verify P0 security: guest order endpoint NEVER leaks operator magicToken; Admin payouts endpoint provides it
  const orderRes = await request.get(`/api/v1/orders/${orderCode}`);
  expect(orderRes.ok()).toBe(true);
  const orderJson = await orderRes.json();
  expect(orderJson.order.vouchers[0].magicToken).toBeUndefined();

  // Sign in as Admin to retrieve the captain magic link from Backoffice Payouts Ledger
  await request.post("/api/v1/auth/otp", { data: { phone: "0800000000" } });
  const verifyRes = await request.post("/api/v1/auth/verify", {
    data: { phone: "0800000000", otp: "123456", client: "app" },
  });
  const { token: adminToken } = await verifyRes.json();
  const payoutsRes = await request.get("/api/v1/ops/payouts", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  expect(payoutsRes.ok()).toBe(true);
  const payoutsJson = await payoutsRes.json();
  const transferRow = payoutsJson.ledger.rows.find(
    (r: { orderCode: string; kind: string; magicToken?: string }) => r.orderCode === orderCode && r.kind === "transfer",
  );
  const magicToken: string = transferRow.magicToken;
  expect(magicToken).toMatch(/^op_/);

  await page.goto(`/operator/run/${magicToken}`);
  await expect(page.getByText("SEATOO CAPTAIN MAGIC LINK")).toBeVisible();
  await page.getByRole("button", { name: /1\. รับงานทริปนี้แล้ว/ }).click();
  await expect(page.getByText(/ยืนยันรับงานเรียบร้อยแล้ว/)).toBeVisible();
  await page.getByRole("button", { name: /3\. ยืนยันบริการสำเร็จ/ }).click();
  await expect(page.getByText(/REDEEMED ✓/)).toBeVisible();

  // 7. Verify RFC 5545 iCal Room Sync feed for partner resorts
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

test("GL-2: core transfer stays bookable from its PDP into the cart", async ({ page }) => {
  await page.goto("/item/hdy-lipe-roundtrip");
  await expect(page.getByTestId("item-enquire-card")).toHaveCount(0);
  await page.getByRole("button", { name: /เพิ่มลงตะกร้าทริป|Add to Trip Cart/ }).click();
  await page.goto("/cart");
  await expect(page.getByRole("button", { name: /ชำระเงิน .* และออก QR ทันที|Pay .* & Issue QR Wallet/ })).toBeVisible();
  await expect(page.getByTestId("cart-not-bookable")).toHaveCount(0);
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
