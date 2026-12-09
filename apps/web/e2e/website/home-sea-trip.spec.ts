import { expect, test, type Page } from "@playwright/test";

/**
 * V-11 / W-3 smoke: the home page — headline, five sections, ?lang=, the sea-category menu on /journal and
 * valid schema.org JSON-LD. Thai by default; English via the `lang` cookie.
 */

const CATEGORIES_TH = ["เกาะ & หาด", "ดำน้ำ", "กิจกรรมทางน้ำ", "อาหาร", "การเดินทาง", "วางแผนทริป"];
const CATEGORIES_EN = ["Islands & Beaches", "Diving & Snorkelling", "Kayak, SUP & Longtail", "Food", "Getting There", "Trip Planning"];

async function jsonLd(page: Page) {
  const raw = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(raw.length).toBeGreaterThan(0);
  return raw.map((s) => JSON.parse(s) as Record<string, unknown>);
}

test("home (TH): headline, sub-line, island cards, five sections", async ({ page }) => {
  const res = await page.goto("/");
  expect(res?.ok()).toBeTruthy();

  await expect(page.locator("h1").first()).toContainText("ไปทะเล");
  await expect(page.locator("h1").first()).toContainText("ไม่ต้องคิดเอง");
  await expect(page.getByTestId("home-hero")).toContainText("ลงเครื่องแล้วถึงเกาะ ในตั๋วเดียว");
  for (const id of ["home-hero", "home-islands", "home-how", "home-guarantee", "home-faq"])
    await expect(page.getByTestId(id)).toBeVisible();
  // The header Book button goes to /book.
  await expect(page.getByTestId("header-book")).toHaveAttribute("href", "/book");
});

test("home (EN): headline", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: "lang", value: "en", url: baseURL! }]);
  await page.goto("/");
  await expect(page.locator("h1").first()).toContainText("The sea, sorted.");
  await expect(page.getByTestId("header-book")).toHaveText("Book now");
});

test("W-1: ?lang=en switches the site to English", async ({ page }) => {
  await page.goto("/?lang=en");
  await expect(page.locator("h1").first()).toContainText("The sea, sorted.", { timeout: 15_000 });
  await page.goto("/islands");
  await expect(page.locator("h1")).toHaveText("All islands");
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

test("the sea-category menu lives on /journal (TH and EN)", async ({ page, context, baseURL }) => {
  await page.goto("/journal");
  const nav = page.getByRole("navigation", { name: "หมวดทะเล" });
  for (const name of CATEGORIES_TH) await expect(nav.getByRole("link", { name, exact: true })).toBeVisible();
  await expect(nav.getByRole("link", { name: "ดำน้ำ", exact: true })).toHaveAttribute("href", "/journal?cat=diving");

  await context.addCookies([{ name: "lang", value: "en", url: baseURL! }]);
  await page.goto("/journal");
  const en = page.getByRole("navigation", { name: "Sea guides" });
  for (const name of CATEGORIES_EN) await expect(en.getByRole("link", { name, exact: true })).toBeVisible();
});
