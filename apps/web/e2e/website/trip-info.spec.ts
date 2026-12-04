import { expect, test } from "@playwright/test";

/**
 * V-12 flight suggestions + V-8 sea widget on /planner and /r/[slug].
 * Throwaway DB → every flight has its full pilot quota. The sea forecast may be unavailable offline;
 * the widget then still shows the season and the disclaimer.
 */

const inAWeek = () => new Date(Date.now() + 7 * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });

test("V-12: /planner date → flights that make the boat with seats + airline link → pick fills the form", async ({ page }) => {
  const date = inAWeek();
  await page.goto("/planner");
  await page.locator('input[type="date"]').fill(date);

  const picker = page.getByRole("region", { name: `เที่ยวบินที่ลงหาดใหญ่ทันเรือ วันที่ ${date}` });
  await expect(picker).toBeVisible({ timeout: 15_000 });
  await expect(picker).toContainText("ไม่ได้ขายตั๋วเครื่องบิน");

  const row = picker.locator('li[data-flight="FD3102"]');
  await expect(row).toContainText("08:05");
  await expect(row).toContainText(/เหลือ \d+ ที่/);
  const airline = row.getByRole("link", { name: "จองกับสายการบิน" });
  await expect(airline).toHaveAttribute("target", "_blank");
  await expect(airline).toHaveAttribute("rel", /noopener/);
  await expect(airline).toHaveAttribute("href", /^https:\/\//);
  // Flights that land after the cutoff are not suggested.
  await expect(picker.locator('li[data-flight="FD3106"]')).toHaveCount(0);

  await row.getByRole("button", { name: "เลือก FD3102" }).click();
  await expect(page.getByPlaceholder("FD3102")).toHaveValue("FD3102");
  await expect(page.getByText(/FD3102 เข้าเงื่อนไข/)).toBeVisible({ timeout: 15_000 });
  await expect(row.getByRole("button", { name: "เลือกแล้ว" })).toHaveAttribute("aria-pressed", "true");

  // Return-flight suggestions are information with airline links.
  const home = page.getByRole("region", { name: "เที่ยวบินขากลับจากหาดใหญ่" });
  await expect(home).toBeVisible();
  await expect(home.getByRole("link", { name: "จองกับสายการบิน" }).first()).toHaveAttribute("target", "_blank");
});

test("V-12: /r/[slug] date → pick a flight from the list fills the booking form", async ({ page }) => {
  const date = inAWeek();
  await page.goto(`/r/akira-lipe?date=${date}`);
  const picker = page.getByRole("region", { name: `เที่ยวบินที่ลงหาดใหญ่ทันเรือ วันที่ ${date}` });
  const row = picker.locator('li[data-flight="VZ320"]');
  await expect(row).toContainText(/เหลือ \d+ ที่/, { timeout: 15_000 });
  await row.getByRole("button", { name: "เลือก VZ320" }).click();

  await expect(page.getByPlaceholder("FD3102")).toHaveValue("VZ320");
  await expect(page.getByText(/VZ320 เข้าเงื่อนไข/)).toBeVisible({ timeout: 15_000 });
  // Bookable → the list makes room for travellers and price.
  await expect(page.getByRole("button", { name: /ต่อไป: ข้อมูลผู้เดินทาง/ })).toBeVisible();

  // Step 2 shows return-flight suggestions for the return date.
  await page.getByRole("button", { name: /ต่อไป: ข้อมูลผู้เดินทาง/ }).click();
  await expect(page.getByRole("region", { name: /เที่ยวบินขากลับจากหาดใหญ่ วันที่/ })).toBeVisible();
});

test("V-8: sea widget shows the season and the guidance-only disclaimer", async ({ page }) => {
  for (const path of ["/planner", "/r/akira-lipe"]) {
    await page.goto(path);
    const widget = page.getByRole("region", { name: "ทะเลหลีเป๊ะช่วงนี้" });
    await expect(widget).toBeVisible({ timeout: 15_000 });
    await expect(widget).toHaveAttribute("data-season", /^(high|shoulder|monsoon)$/);
    await expect(widget).toContainText("ข้อมูลประกอบเท่านั้น เรือออกหรือไม่ ผู้ให้บริการเรือเป็นคนตัดสิน");
  }
});
