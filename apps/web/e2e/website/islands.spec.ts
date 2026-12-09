import { expect, test, type Page } from "@playwright/test";
import { ROUTES } from "@seatoo/domain/routes";

/**
 * W-1 / W-2 / W-3 smoke: island pages, the home island cards, the /explore + /transfers redirects and no
 * sideways scrolling on a 375 px phone. Thai by default.
 */

async function noHorizontalOverflow(page: Page, path: string) {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const { scroll, client } = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    client: document.documentElement.clientWidth,
  }));
  expect(scroll, `${path} scrollWidth`).toBeLessThanOrEqual(client);
}

test("W-2: /islands lists every route, grouped live → soon → info", async ({ page }) => {
  const res = await page.goto("/islands");
  expect(res?.ok()).toBeTruthy();
  for (const r of ROUTES) {
    const card = page.locator(`[data-testid="island-card"][data-island="${r.id}"]`);
    await expect(card, r.id).toHaveCount(1);
    await expect(card, r.id).toHaveAttribute("href", `/islands/${r.id}`);
    await expect(card, r.id).toHaveAttribute("data-status", r.status);
    await expect(page.getByTestId(`islands-${r.status}`).locator(`[data-island="${r.id}"]`)).toHaveCount(1);
  }
});

test("W-2: every island page exists; an unknown island is a 404", async ({ page }) => {
  for (const r of ROUTES) {
    const res = await page.goto(`/islands/${r.id}`);
    expect(res?.status(), r.id).toBe(200);
    await expect(page.getByTestId("island-booking-box"), r.id).toHaveAttribute("data-status", r.status);
  }
  const res = await page.goto("/islands/atlantis");
  expect(res?.status()).toBe(404);
});

test("W-2: a coming-soon island has no ฿ and shows the waitlist + WhatsApp", async ({ page }) => {
  const soon = ROUTES.find((r) => r.status === "soon")!;
  await page.goto(`/islands/${soon.id}`);
  await expect(page.locator("main")).not.toContainText("฿");
  await expect(page.getByTestId("island-waitlist")).toBeVisible();
  await expect(page.getByTestId("island-whatsapp")).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
  await expect(page.getByTestId("island-book")).toHaveCount(0);
});

test("W-2: the waitlist posts to the API", async ({ page }) => {
  await page.goto("/islands/kood");
  const form = page.getByTestId("island-waitlist");
  await form.locator("#waitlist-contact").fill(`w2-${Date.now()}@example.com`);
  await form.locator('input[type="checkbox"]').check();
  const sent = page.waitForResponse((r) => r.url().endsWith("/api/v1/waitlist"));
  await form.getByRole("button", { name: "แจ้งเตือนฉัน" }).click();
  expect((await sent).status()).toBe(201);
  await expect(page.getByTestId("island-waitlist")).toHaveAttribute("role", "status");
});

test("W-2: the Koh Lipe page has the price, Book and the trips", async ({ page }) => {
  await page.goto("/islands/lipe");
  const box = page.getByTestId("island-booking-box");
  await expect(box).toHaveAttribute("data-status", "live");
  await expect(box).toContainText("฿3,400");
  await expect(box.getByTestId("island-book")).toHaveAttribute("href", "/book?island=lipe");
  await expect(page.locator("#trips [data-catalog-card]").first()).toBeVisible();
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((s) => JSON.parse(s));
  expect(ld.some((d) => d["@type"] === "TouristDestination")).toBe(true);
});

test("W-3: home has island cards for live + soon islands, not the travel-info island", async ({ page }) => {
  await page.goto("/");
  const cards = page.getByTestId("home-islands").getByTestId("island-card");
  await expect(cards).toHaveCount(ROUTES.filter((r) => r.status !== "info").length);
  await expect(page.locator('[data-testid="island-card"][data-island="chang"]')).toHaveCount(0);
});

test("W-2: /explore and /transfers redirect into the island pages", async ({ page }) => {
  await page.goto("/explore");
  await expect(page).toHaveURL(/\/islands$/);
  await page.goto("/explore?route=tao");
  await expect(page).toHaveURL(/\/islands\/tao$/);
  await page.goto("/transfers");
  await expect(page).toHaveURL(/\/islands\/lipe(#trips)?$/);
});

test("W-1 (R-31): no sideways scrolling at 375 px on /, /islands and /islands/lipe", async ({ page }) => {
  for (const path of ["/", "/islands", "/islands/lipe"]) await noHorizontalOverflow(page, path);
  // The ☰ menu holds currency, language and sign-in on a phone.
  await page.goto("/");
  await page.getByRole("button", { name: "เมนู" }).click();
  const menu = page.locator("#mobile-nav-menu");
  await expect(menu.locator("#currency-mobile")).toBeVisible();
  await expect(menu.getByRole("button", { name: "English" })).toBeVisible();
  await expect(menu.getByRole("button", { name: "เข้าสู่ระบบ" })).toBeVisible();
});
