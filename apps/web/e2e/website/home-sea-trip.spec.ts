import { expect, test, type Page } from "@playwright/test";

/**
 * V-11 smoke: the SEATOO Trip home page — headline, CTA to /planner, the sea-category menu and
 * valid schema.org JSON-LD. Thai by default; English via the `lang` cookie.
 */

const CATEGORIES_TH = ["เกาะ & หาด", "ดำน้ำ", "กิจกรรมทางน้ำ", "อาหาร", "การเดินทาง", "วางแผนทริป"];
const CATEGORIES_EN = ["Islands & Beaches", "Diving & Snorkelling", "Kayak, SUP & Longtail", "Food", "Getting There", "Trip Planning"];

async function jsonLd(page: Page) {
  const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(raw.length).toBeGreaterThan(0);
  return raw.map((s) => JSON.parse(s) as Record<string, unknown>);
}

test("home (TH): headline, CTA to /planner, sea categories", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.ok()).toBeTruthy();

  await expect(page.locator("h1").first()).toContainText("ไปทะเล");
  await expect(page.locator("h1").first()).toContainText("ไม่ต้องคิดเอง");
  await expect(page.getByRole("link", { name: "จองเลย" }).first()).toHaveAttribute("href", "/planner");

  const nav = page.getByRole("navigation", { name: "หมวดทะเล" });
  for (const name of CATEGORIES_TH) await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "ดำน้ำ", exact: true })).toHaveAttribute("href", "/journal?cat=diving");
});

test("home (EN): headline and sea categories", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "lang", value: "en", url: baseURL! }]);
  await page.goto("/");
  await expect(page.locator("h1").first()).toContainText("The sea, sorted.");
  await expect(page.getByRole("link", { name: "Book now" }).first()).toHaveAttribute("href", "/planner");
  const nav = page.getByRole("navigation", { name: "Sea guides" });
  for (const name of CATEGORIES_EN) await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
});

test("home JSON-LD parses: TravelAgency, Product offer in THB, FAQPage", async ({ page }) => {
  await page.goto("/");
  const docs = await jsonLd(page);
  const byType = (t: string) => docs.find((d) => d["@type"] === t);

  expect(byType("TravelAgency")?.name).toBe("SEATOO");
  const offer = byType("Product")?.offers as Record<string, unknown>;
  expect(offer.priceCurrency).toBe("THB");
  expect(typeof offer.price).toBe("number");
  expect(String(offer.url)).toMatch(/\/planner$/);
  const faq = byType("FAQPage")?.mainEntity as unknown[];
  expect(faq.length).toBeGreaterThan(0);
});

test("sea category opens the filtered journal with Article JSON-LD on posts", async ({ page }) => {
  await page.goto("/journal?cat=diving");
  const nav = page.getByRole("navigation", { name: "หมวดทะเล" });
  await expect(nav.getByRole("link", { name: "ดำน้ำ", exact: true })).toHaveAttribute("aria-current", "page");

  const firstPost = page.locator('main a[href^="/journal/"]').first();
  await firstPost.click();
  await expect(page).toHaveURL(/\/journal\/[^/?]+$/);
  const docs = await jsonLd(page);
  const article = docs.find((d) => d["@type"] === "Article");
  expect(article?.headline).toBeTruthy();
  expect(article?.datePublished).toMatch(/^\d{4}-\d{2}-\d{2}$/);
});
