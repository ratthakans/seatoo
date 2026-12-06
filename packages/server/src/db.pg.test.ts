/**
 * P-16 / P-17: the Postgres backend, run against an in-process Postgres (PGlite) — same SQL as Supabase.
 */
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SqlDriver } from "./db";

process.env.SEATOO_ADMIN_PHONES = "0801112222";
let db: typeof import("./db");
let bookings: typeof import("./bookings");
let auth: typeof import("./auth");
let otp: typeof import("./notifications");
let pg: PGlite;

function pgliteDriver(p: PGlite): SqlDriver {
  return {
    query: async (text, params) => (await p.query<Record<string, unknown>>(text, params as unknown[])).rows,
    tx: (fn) =>
      p.transaction((tx) => fn(async (text, params) => (await tx.query<Record<string, unknown>>(text, params as unknown[])).rows)),
  };
}

beforeAll(async () => {
  pg = new PGlite();
  db = await import("./db");
  db.setSqlDriverForTests(pgliteDriver(pg));
  bookings = await import("./bookings");
  auth = await import("./auth");
  otp = await import("./notifications");
});

afterAll(async () => {
  db.setSqlDriverForTests(null);
  await pg.close();
});

const inDays = (n: number) => {
  const d = new Date(db.today() + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

function newBooking(pax: number, date = inDays(6)) {
  return bookings.createConciergeBooking({
    flightCode: "FD3102",
    date,
    returnDate: inDays(9),
    contact: { name: "Test Guest", phone: "0861112233" },
    passengers: Array.from({ length: pax }, (_, i) => ({ fullName: `Guest ${i}`, idNumber: `X00${i}`, nationality: "INTL" as const })),
    pdpaAccepted: true,
  });
}

describe("postgres store (P-16)", () => {
  it("creates the schema with RLS on, seeds no demo users, and adds admins from env", async () => {
    const d = await db.readDb();
    expect(d.users.map((u) => [u.phone, u.role])).toEqual([["0801112222", "admin"]]);
    const rls = await pg.query<{ relname: string; relrowsecurity: boolean }>(
      `select c.relname, c.relrowsecurity from pg_class c join pg_namespace n on n.oid = c.relnamespace
       where n.nspname = 'seatoo' and c.relkind = 'r' order by 1`,
    );
    expect(rls.rows.map((r) => r.relname)).toEqual([
      "bookings",
      "delay_log",
      "drivers",
      "guarantee_cases",
      "kv",
      "orders",
      "partner_leads",
      "reviews",
      "sessions",
      "users",
      "waitlist",
    ]);
    expect(rls.rows.every((r) => r.relrowsecurity)).toBe(true);
  });

  it("never sells more than the flight quota, even when bookings arrive together", async () => {
    const results = await Promise.allSettled([newBooking(2), newBooking(2), newBooking(2)]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(2);
    const rejected = results.find((r) => r.status === "rejected") as PromiseRejectedResult;
    expect(rejected.reason.code).toBe("flight_quota_full");
    expect(await bookings.bookedPaxOnFlight(inDays(6), "FD3102")).toBe(4);
  });

  it("keeps newest bookings first and saves updates to one row", async () => {
    const a = await newBooking(1, inDays(7));
    const b = await newBooking(1, inDays(7));
    const list = (await db.readDb()).bookings.map((x) => x.code);
    expect(list.indexOf(b.code)).toBeLessThan(list.indexOf(a.code));
    await bookings.setReturnBoat(a.code, "11:30", { phone: "0861112233" });
    expect((await bookings.getBooking(a.code))?.returnBoat).toBe("11:30");
    const rows = await pg.query("select 1 from seatoo.bookings where id = $1", [a.code]);
    expect(rows.rows).toHaveLength(1);
  });

  it("saves nothing when the change throws", async () => {
    await expect(
      db.mutateDb((d) => {
        d.users.push({ id: "u-ghost", phone: "0899990000", name: "Ghost", role: "traveler", points: 0, createdAt: db.nowIso() });
        throw new Error("boom");
      }),
    ).rejects.toThrow("boom");
    expect((await db.readDb()).users.some((u) => u.id === "u-ghost")).toBe(false);
  });

  it("sessions: create, resolve, revoke (row deleted)", async () => {
    const user = await db.upsertTraveler("0861112233", "Test Guest");
    const s = await auth.createSession(user.id, "app");
    expect((await auth.userFromToken(s.token))?.id).toBe(user.id);
    await auth.revokeSession(s.token);
    expect(await auth.userFromToken(s.token)).toBeNull();
    expect((await pg.query("select 1 from seatoo.sessions where id = $1", [s.token])).rows).toHaveLength(0);
  });
});

describe("OTP limits in the database (P-17)", () => {
  it("allows 3 codes per 10 minutes per phone", async () => {
    const modes = [];
    for (let i = 0; i < 4; i++) modes.push((await otp.issueOtp("0870000001")).mode);
    expect(modes).toEqual(["sandbox", "sandbox", "sandbox", "rate_limited"]);
  });

  it("locks the phone after 5 wrong codes, even for the right one", async () => {
    await otp.issueOtp("0870000002");
    for (let i = 0; i < 5; i++) expect(await otp.verifyOtpCode("0870000002", "000000")).toBe(false);
    expect(await otp.verifyOtpCode("0870000002", "123456")).toBe(false);
    await otp.issueOtp("0870000003");
    expect(await otp.verifyOtpCode("0870000003", "123456")).toBe(true);
  });
});
