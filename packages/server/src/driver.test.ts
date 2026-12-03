import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { ConciergeBooking } from "@seatoo/domain/concierge";

// Throwaway database: must be set before db.ts is loaded.
process.env.SEATOO_DB_DIR = mkdtempSync(join(tmpdir(), "seatoo-driver-"));
let db: typeof import("./db");
let driver: typeof import("./driver");

function booking(code: string, over: Partial<ConciergeBooking>): ConciergeBooking {
  return {
    code,
    productId: "hdy-lipe-roundtrip",
    createdAt: "2026-12-01T00:00:00.000Z",
    status: "confirmed",
    source: { type: "direct" },
    contact: { name: "Emma Schneider", phone: "0812345678" },
    passengers: [
      { fullName: "Emma Schneider", idNumber: "X1234567", nationality: "INTL" },
      { fullName: "Jonas Weber", idNumber: "X7654321", nationality: "INTL" },
    ],
    pdpaAcceptedAt: "2026-12-01T00:00:00.000Z",
    date: "2026-12-10",
    flight: { code: "FD3102", scheduledArrival: "08:05" },
    boat: "13:30",
    cutoff: "09:15",
    returnDate: "2026-12-13",
    quote: {
      productId: "hdy-lipe-roundtrip",
      pax: 2,
      pricePerPerson: 3400,
      total: 6800,
      resortCommission: 0,
      parkFeeDueOnSite: 400,
      estimatedCost: 0,
      estimatedContribution: 0,
    },
    ...over,
  } as ConciergeBooking;
}

beforeAll(async () => {
  db = await import("./db");
  driver = await import("./driver");
  await db.mutateDb((d) => {
    d.bookings.push(
      booking("SC1", { checkIn: { airport: { at: "2026-12-10T01:10:00.000Z", by: "u-pier" } } }),
      booking("SC2", { flight: { code: "VZ320", scheduledArrival: "08:40" }, contact: { name: "ปภาวี ศรีสุข", phone: "0899999999" } }),
      booking("SC3", { status: "pending_payment", holdExpiresAt: "2099-01-01T00:00:00.000Z" }),
      booking("SC4", { date: "2026-12-07", returnDate: "2026-12-10", returnBoat: "09:30" }),
    );
  });
});

describe("driver runs (X-2)", () => {
  it("groups confirmed outbound bookings by boat, earliest flight first", async () => {
    const runs = await driver.driverRuns("2026-12-10");
    const out = runs.find((r) => r.direction === "to_pier")!;
    expect(out.boat).toBe("13:30");
    expect(out.pax).toBe(4);
    expect(out.bookings.map((b) => b.code)).toEqual(["SC1", "SC2"]);
    expect(out.bookings[0].checkedIn).toBe(true);
    expect(out.bookings[1].leadName).toBe("ปภาวี");
  });

  it("includes return runs and skips unpaid bookings", async () => {
    const runs = await driver.driverRuns("2026-12-10");
    expect(runs.find((r) => r.direction === "to_airport")?.bookings.map((b) => b.code)).toEqual(["SC4"]);
    expect(runs.flatMap((r) => r.bookings).some((b) => b.code === "SC3")).toBe(false);
  });

  it("never exposes phone, IDs or money", async () => {
    const json = JSON.stringify(await driver.driverRuns("2026-12-10"));
    for (const secret of ["0812345678", "X1234567", "Schneider", "6800"]) expect(json).not.toContain(secret);
  });
});

describe("return boat (B-2)", () => {
  it("owner by phone can set it; it shows on the return run", async () => {
    const bookings = await import("./bookings");
    await expect(bookings.setReturnBoat("SC1", "10:00", { phone: "0812345678" })).rejects.toThrow("invalid_return_boat");
    await expect(bookings.setReturnBoat("SC1", "11:30", { phone: "0899999999" })).rejects.toThrow("phone_mismatch");
    await expect(bookings.setReturnBoat("NOPE", "11:30", { phone: "0812345678" })).rejects.toThrow("not_found");
    expect((await bookings.setReturnBoat("sc1", "11:30", { phone: "+66 81 234 5678" })).returnBoat).toBe("11:30");
    const back = (await driver.driverRuns("2026-12-13")).find((r) => r.direction === "to_airport");
    expect(back?.boat).toBe("11:30");
  });

  it("returnFlightsFor: an earlier boat makes every later flight", async () => {
    const { returnFlightsFor } = await import("@seatoo/domain/schedule");
    expect(returnFlightsFor("09:30").length).toBe(5);
    expect(returnFlightsFor("13:30").map((f) => f.code)).toEqual(["TG266", "FD3115"]);
  });
});
