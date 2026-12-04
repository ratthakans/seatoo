import { expect, test } from "@playwright/test";

/** API smoke (PM): the /api/v1 contract every product relies on. */
async function signIn(request: import("@playwright/test").APIRequestContext, phone: string) {
  await request.post("/api/v1/auth/otp", { data: { phone } });
  const r = await request.post("/api/v1/auth/verify", { data: { phone, otp: "123456", client: "app" } });
  expect(r.ok()).toBeTruthy();
  return (await r.json()) as { token: string; user: { role: string } };
}

test("eligibility: 13:30 boat has a 09:15 cutoff", async ({ request }) => {
  const r = await request.get("/api/v1/eligibility");
  expect(r.ok()).toBeTruthy();
  const body = await r.json();
  expect(body.flights.length).toBeGreaterThan(0);
  expect(JSON.stringify(body.flights)).toContain('"cutoff":"09:15"');
});

test("eligibility list: seats left, airline link, return flights (V-12)", async ({ request }) => {
  const body = await (await request.get("/api/v1/eligibility?date=2027-01-15")).json();
  expect(body.date).toBe("2027-01-15");
  const f = body.flights[0];
  expect(typeof f.seatsLeft).toBe("number");
  expect("airlineUrl" in f).toBeTruthy();
  expect(Array.isArray(body.returnFlights)).toBeTruthy();
});

test("sea report has a season and a days list (V-8)", async ({ request }) => {
  const r = await request.get("/api/v1/sea");
  expect(r.ok()).toBeTruthy();
  const body = await r.json();
  expect(["high", "shoulder", "monsoon"]).toContain(body.season);
  expect(Array.isArray(body.days)).toBeTruthy(); // may be empty when Open-Meteo is unreachable
});

test("island guide has the 4 sections (V-4)", async ({ request }) => {
  const body = await (await request.get("/api/v1/island-guide")).json();
  expect(body.sections.map((s: { kind: string }) => s.kind)).toEqual(["islands", "diving", "water", "food"]);
});

test("guest sign-in creates an account and /me works with Bearer", async ({ request }) => {
  const { token, user } = await signIn(request, "0861234567");
  expect(user.role).toBe("traveler");
  const me = await request.get("/api/v1/me", { headers: { Authorization: `Bearer ${token}` } });
  expect(me.ok()).toBeTruthy();
});

test("legacy /api/auth is gone", async ({ request }) => {
  expect((await request.get("/api/auth/me")).status()).toBe(404);
});

test("legacy multi-product APIs are gone (X-1)", async ({ request }) => {
  for (const path of [
    "/api/search",
    "/api/trips",
    "/api/splits/x",
    "/api/flights",
    "/api/misc",
    "/api/advisory",
    "/api/admin",
    "/api/payments/promptpay",
  ]) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
});

test("ops creates a Host who can then sign in as pier", async ({ request }) => {
  const admin = await signIn(request, "0800000000");
  const headers = { Authorization: `Bearer ${admin.token}` };
  const r = await request.post("/api/v1/ops/staff", { headers, data: { phone: "0871112222", name: "Smoke Host", role: "pier" } });
  expect(r.ok()).toBeTruthy();
  const host = await signIn(request, "0871112222");
  expect(host.user.role).toBe("pier");
  expect((await request.get("/api/v1/ops/staff", { headers: { Authorization: `Bearer ${host.token}` } })).status()).toBe(403);
});

test("security headers on pages and API (S-9)", async ({ request }) => {
  for (const path of ["/", "/api/v1/eligibility"]) {
    const h = (await request.get(path)).headers();
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(h["x-powered-by"]).toBeUndefined();
  }
});

test("Stripe webhook refuses unsigned events; the Omise alias is gone (S-10)", async ({ request }) => {
  const forged = { type: "checkout.session.completed", data: { object: { id: "cs_test_forged", object: "checkout.session" } } };
  const r = await request.post("/api/v1/payments/webhook", { data: forged });
  expect(r.status()).toBe(400);
  expect((await r.json()).error).toBe("invalid_signature");
  expect((await request.post("/api/payments/webhook", { data: forged })).status()).toBe(404);
});
