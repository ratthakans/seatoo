import { expect, test } from "@playwright/test";

/** API smoke (PM): the /api/v1 contract every product relies on. */
const tokenCache = new Map<string, { token: string; user: { role: string } }>();
async function signIn(request: import("@playwright/test").APIRequestContext, phone: string) {
  if (tokenCache.has(phone)) return tokenCache.get(phone)!;
  await request.post("/api/v1/auth/otp", { data: { phone } });
  const r = await request.post("/api/v1/auth/verify", { data: { phone, otp: "123456", client: "app" } });
  expect(r.ok()).toBeTruthy();
  const data = (await r.json()) as { token: string; user: { role: string } };
  tokenCache.set(phone, data);
  return data;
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

test("routes: Koh Lipe live, wave-2 islands soon; other islands can't be booked yet (I-1)", async ({ request }) => {
  const { routes } = await (await request.get("/api/v1/routes")).json();
  expect(routes.find((r: { id: string }) => r.id === "lipe").status).toBe("live");
  expect(routes.filter((r: { wave: number }) => r.wave === 2)).toHaveLength(6);
  const chang = routes.find((r: { id: string }) => r.id === "chang");
  expect(chang?.status).toBe("info");
  expect(chang?.wave).toBeUndefined();
  expect(chang?.zones.map((z: { id: string }) => z.id)).toContain("kai-bae");
  expect((await request.get("/api/v1/eligibility?route=kood")).status()).toBe(409);
  expect((await request.get("/api/v1/eligibility?route=samui")).status()).toBe(400);
  const sea = await (await request.get("/api/v1/sea?route=tao")).json();
  expect(sea.route).toBe("tao");
  expect((await (await request.get("/api/v1/island-guide?route=tao")).json()).sections).toEqual([]);
});

test("waitlist: joins a soon island, refuses a live one, admin sees counts (I-2)", async ({ request }) => {
  const ok = await request.post("/api/v1/waitlist", { data: { route: "kood", phone: "0891112222", consent: true, source: "smoke" } });
  expect(ok.status()).toBe(201);
  expect((await request.post("/api/v1/waitlist", { data: { route: "lipe", phone: "0891112222", consent: true } })).status()).toBe(409);
  expect((await request.post("/api/v1/waitlist", { data: { route: "kood", phone: "0891112222" } })).status()).toBe(400);
  const closed = await request.post("/api/v1/waitlist", { data: { route: "chang", phone: "0891112222", consent: true } });
  expect(closed.status()).toBe(409);
  expect((await closed.json()).error).toBe("waitlist_closed");
  expect((await request.get("/api/v1/ops/waitlist")).status()).toBe(401);
  const { token } = await signIn(request, "0800000000");
  const report = await (await request.get("/api/v1/ops/waitlist", { headers: { Authorization: `Bearer ${token}` } })).json();
  expect(report.counts.kood).toBeGreaterThanOrEqual(1);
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

test("Master Edition v8.0 Auto-Ops: Gate 4 dispatch → 1-tap driver magic link → Arrival Sync → telemetry & Gate 2 metrics", async ({
  request,
}) => {
  const admin = await signIn(request, "0800000000");
  const auth = { Authorization: `Bearer ${admin.token}` };

  // 1. Create and pay a booking in sandbox mode
  const created = await request.post("/api/v1/bookings", {
    data: {
      flightCode: "FD3102",
      date: "2027-02-10",
      returnDate: "2027-02-13",
      resortSlug: "idyllic-concept",
      roomNumber: "Villa 4",
      contact: { name: "Alex Mercer", phone: "0892223344" },
      passengers: [{ fullName: "Alex Mercer", idNumber: "P1234567", nationality: "INTL" }],
      pdpaAccepted: true,
    },
  });
  expect(created.status()).toBe(201);
  const { booking } = await created.json();
  const paid = await request.post(`/api/v1/bookings/${booking.code}/pay`, { data: { method: "card" } });
  expect(paid.ok()).toBeTruthy();

  // 2. Admin lists drivers & assigns Gate 4 dispatch (receives signed magic link)
  const drvRes = await request.get("/api/v1/ops/drivers", { headers: auth });
  expect(drvRes.ok()).toBeTruthy();
  const { drivers } = await drvRes.json();
  expect(drivers.length).toBeGreaterThan(0);

  const disp = await request.patch(`/api/v1/ops/bookings/${booking.code}/dispatch`, {
    headers: auth,
    data: { driverId: drivers[0].id, vanTime: "08:45", notifyGuest: false },
  });
  expect(disp.ok()).toBeTruthy();
  const { magicToken } = await disp.json();
  expect(typeof magicToken).toBe("string");

  // 3. Driver opens PDPA-minimized magic run and taps Gate 4 → Picked up → Arrived pier
  const magicRun = await request.get(`/api/v1/driver/magic/${encodeURIComponent(magicToken)}`);
  expect(magicRun.ok()).toBeTruthy();
  const runBody = await magicRun.json();
  expect(runBody.leadName).toBe("Alex");
  expect(JSON.stringify(runBody)).not.toContain("0892223344");
  expect(JSON.stringify(runBody)).not.toContain("P1234567");

  for (const event of ["at_gate_4", "picked_up", "arrived_pier"] as const) {
    const ev = await request.post("/api/v1/driver/events", { data: { magicToken, event } });
    expect(ev.ok()).toBeTruthy();
    expect((await ev.json()).status).toBe(event);
  }

  // 4. Guest Gate 4 feedback + Moment 3 LINE Arrival Sync
  const fb = await request.post(`/api/v1/bookings/${booking.code}/gate-feedback`, {
    data: { feedback: "met_driver", phone: "0892223344" },
  });
  expect(fb.ok()).toBeTruthy();
  expect((await fb.json()).booking.telemetry.guestMetDriverAt).toBeTruthy();

  const sync = await request.post(`/api/v1/ops/bookings/${booking.code}/arrival-sync`, { headers: auth, data: { etaHHMM: "12:45" } });
  expect(sync.ok()).toBeTruthy();
  expect((await sync.json()).message).toContain("Villa 4");

  // 5. Telemetry & Validation Gate 2 metrics
  const tel = await request.get("/api/v1/ops/telemetry", { headers: auth });
  expect(tel.ok()).toBeTruthy();
  expect((await tel.json()).configured.cutoff).toBe("09:15");

  const metrics = await request.get("/api/v1/ops/metrics", { headers: auth });
  expect(metrics.ok()).toBeTruthy();
  const m = await metrics.json();
  expect(m.paymentProvider).toBe("stripe");
  expect(m.paidPax).toBeGreaterThanOrEqual(1);
});
