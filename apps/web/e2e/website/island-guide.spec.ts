import { expect, test, type Page } from "@playwright/test";

/** V-5: "what to do on Koh Lipe" on a paid ticket (site defaults to Thai). */

const newPhone = () => `08${Math.floor(10_000_000 + Math.random() * 89_999_999)}`;
const ymd = (offset: number) => new Date(Date.now() + offset * 86_400_000).toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });

async function createBooking(page: Page, days: number) {
  const res = await page.request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: ymd(days),
      returnDate: ymd(days + 3),
      resortSlug: "akira-lipe",
      contact: { name: "Guide Guest", phone: newPhone() },
      passengers: [{ fullName: "Guide Guest", idNumber: "AB1234567", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(res.status()).toBe(201);
  return ((await res.json()) as { booking: { code: string } }).booking.code;
}

/** Pay in sandbox, or (no sandbox on the smoke server) serve the real booking back as confirmed. */
async function markPaid(page: Page, code: string) {
  const pay = await page.request.post(`/api/v1/bookings/${code}/pay`, { data: { method: "promptpay" } });
  if (pay.status() === 503 || !pay.ok()) {
    await page.route(`**/api/v1/bookings/${code}`, async (route) => {
      const res = await route.fetch();
      const body = (await res.json()) as { booking: { status: string } };
      body.booking.status = "confirmed";
      await route.fulfill({ response: res, json: body });
    });
  }
}

test("V-5: a paid ticket shows what to do on Koh Lipe — 4 topics with journal links, no partner placeholders", async ({ page }) => {
  const code = await createBooking(page, 2);
  await markPaid(page, code);
  await page.goto(`/booking/${code}`);

  const guide = page.getByTestId("island-guide");
  await expect(guide).toBeVisible({ timeout: 15_000 });
  await expect(guide.getByRole("heading", { name: "ทำอะไรดีบนเกาะ" })).toBeVisible();
  for (const kind of ["islands", "diving", "water", "food"]) {
    const card = page.getByTestId(`island-guide-${kind}`);
    await expect(card).toBeVisible();
    await expect(card.locator('a[href^="/journal/"]').first()).toBeVisible();
  }
  // No partners are signed yet: nothing partner-related on the page.
  await expect(page.getByTestId("island-guide-partner")).toHaveCount(0);

  await guide.locator('a[href^="/journal/"]').first().click();
  await expect(page).toHaveURL(/\/journal\/[a-z0-9-]+$/);
});

test("V-5: an unpaid ticket doesn't show the island guide", async ({ page }) => {
  const code = await createBooking(page, 3);
  await page.goto(`/booking/${code}`);
  await expect(page.getByText(code, { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(page.getByTestId("island-guide")).toHaveCount(0);
});
