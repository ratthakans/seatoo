import { expect, test, type Page } from "@playwright/test";

/**
 * W-5 copy smoke: one language per page and only claims that are true today.
 * Thai pages (the default) must not carry the English product jargon the plan removed, and no page may make the
 * claims the plan forbids. Reads the visible + collapsed text of <main> (JSON-LD scripts excluded).
 */

const TH_PAGES = [
  "/",
  "/islands",
  "/islands/lipe",
  "/islands/tao",
  "/how-it-works",
  "/guarantee",
  "/for-resorts",
  "/journal",
  "/planner",
  "/book",
  "/login",
  "/register",
  "/register/partner",
];

/** English words a Thai page must not show (proper names like SEATOO, Gate 4, Counter B, WhatsApp are fine). */
const TH_BANNED_ENGLISH = /Pier Host|Concierge|Seamless|Auto-Dispatch|MARKETPLACE|Cashless/i;

/** Claims we can't back today (plan website-pro §2.4). `insurance` is only allowed in the legal /terms. */
const BANNED_CLAIMS =
  /cashless|ไร้เงินสด|ไม่ต้องใช้เงินสด|100%|\bVIP\b|every hand-off|ทุกจุดต่อ|insurance|ประกันภัย|meets? you at (?:the )?(?:arrivals|airport)/i;

async function mainText(page: Page, path: string) {
  const res = await page.goto(path);
  expect(res?.ok(), path).toBeTruthy();
  await page.waitForLoadState("networkidle");
  return page.evaluate(() => {
    const main = (document.querySelector("main") ?? document.body).cloneNode(true) as HTMLElement;
    main.querySelectorAll("script, style").forEach((n) => n.remove());
    return main.textContent ?? "";
  });
}

test("W-5: Thai pages have no English product jargon and no banned claims", async ({ page }) => {
  for (const path of TH_PAGES) {
    const text = await mainText(page, path);
    expect(text, path).not.toMatch(TH_BANNED_ENGLISH);
    expect(text, path).not.toMatch(BANNED_CLAIMS);
  }
});

test("W-5: English pages have no Thai and no banned claims", async ({ page }) => {
  await page.goto("/?lang=en");
  await expect(page.locator("h1").first()).toContainText("The sea, sorted.", { timeout: 15_000 });
  for (const path of ["/", "/islands/lipe", "/how-it-works", "/guarantee", "/for-resorts", "/privacy"]) {
    const text = await mainText(page, path);
    // Thai letters only — the baht sign ฿ (U+0E3F) is fine on an English page.
    expect(text, path).not.toMatch(/[ก-ฺเ-๛]/);
    expect(text, path).not.toMatch(BANNED_CLAIMS);
  }
});

test("W-5: /islands/lipe fits a 375 px phone in ≤ 5,500 px, with 3 trips + 'See all trips'", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.goto("/islands/lipe");
  await page.waitForLoadState("networkidle");
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  expect(height).toBeLessThanOrEqual(5_500);

  const more = page.getByTestId("island-trips-more");
  const hidden = more.locator("[data-catalog-card]");
  await expect(hidden.first()).toBeHidden();
  await more.locator("summary").click();
  await expect(hidden.first()).toBeVisible();
  // #trips stays the anchor /transfers lands on.
  await expect(page.locator("#trips [data-catalog-card]").first()).toBeVisible();
});
