import { expect, test } from "@playwright/test";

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
