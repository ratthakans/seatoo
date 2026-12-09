import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";

process.env.SEATOO_DB_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "seatoo-auto-ops-"));
const db = await import("./db");
const bookings = await import("./bookings");
const autoOps = await import("./auto-ops");

async function createPaidBooking() {
  const b = await bookings.createConciergeBooking({
    flightCode: "FD3102",
    date: db.today(),
    returnDate: "2027-01-10",
    resortSlug: "idyllic-concept",
    roomNumber: "Villa 4",
    contact: { name: "Alex Mercer", phone: "0812345678", whatsapp: "0812345678" },
    passengers: [
      { fullName: "Alex Mercer", idNumber: "P9988776", nationality: "INTL" },
      { fullName: "Maya Lin", idNumber: "P1122334", nationality: "INTL" },
    ],
    pdpaAccepted: true,
  });
  await bookings.markBookingPaid(b.code, "card", "pi_test_123");
  return (await bookings.getBooking(b.code))!;
}

describe("Master Edition v8.0 Auto-Ops", () => {
  beforeEach(() => {
    fs.rmSync(path.join(process.env.SEATOO_DB_DIR!, "seatoo-db.json"), { force: true });
    db.resetDbCacheForTests();
  });

  it("assigns Gate 4 Auto-Dispatch, verifies driver magic link, and captures route telemetry", async () => {
    const b = await createPaidBooking();
    const { booking, magicToken } = await autoOps.assignDispatch(
      b.code,
      { driverId: "drv-ek", vanTime: "08:45", notifyGuest: false },
      "ops",
    );
    expect(booking.dispatch).toMatchObject({
      driverId: "drv-ek",
      vanPlate: "ฮฉ 4821 สงขลา",
      pickupPoint: "Gate 4",
      status: "assigned",
    });

    const run = await autoOps.getDriverMagicRun(magicToken);
    expect(run.code).toBe(b.code);
    expect(run.leadName).toBe("Alex");
    expect(JSON.stringify(run)).not.toContain("0812345678");
    expect(JSON.stringify(run)).not.toContain("P9988776");
    expect(autoOps.verifyDriverMagicToken(magicToken + "tamper")).toBeNull();

    await autoOps.recordDriverEvent(b.code, "at_gate_4", "เอกชัย");
    await autoOps.recordDriverEvent(b.code, "picked_up", "เอกชัย");
    const afterPier = await autoOps.recordDriverEvent(b.code, "arrived_pier", "เอกชัย");
    expect(afterPier.booking.dispatch?.status).toBe("arrived_pier");
    expect(afterPier.booking.telemetry?.gate4ArrivedAt).toBeDefined();
    expect(afterPier.booking.telemetry?.gate4PickedUpAt).toBeDefined();
    expect(afterPier.booking.telemetry?.pierArrivedAt).toBeDefined();
    expect(afterPier.booking.checkIn?.airport).toBeDefined();

    // P-28: Stale tab / delayed earlier milestone must NEVER regress dispatch status backward
    const staleAttempt = await autoOps.recordDriverEvent(b.code, "at_gate_4", "เอกชัย");
    expect(staleAttempt.booking.dispatch?.status).toBe("arrived_pier");
    expect(staleAttempt.pierWelcomeSent).toBe(false);
  });

  it("P-27: idempotencyKey prevents duplicate bookings and double quota holds on retry", async () => {
    const key = "idem-booking-retry-1";
    const first = await bookings.createConciergeBooking({
      flightCode: "FD3102",
      date: db.today(),
      returnDate: "2027-01-10",
      contact: { name: "Retry Guest", phone: "0822223333" },
      passengers: [
        { fullName: "Retry Guest", idNumber: "P1111111", nationality: "TH" },
        { fullName: "Retry Guest 2", idNumber: "P2222222", nationality: "TH" },
      ],
      pdpaAccepted: true,
      idempotencyKey: key,
    });
    const retry = await bookings.createConciergeBooking({
      flightCode: "FD3102",
      date: db.today(),
      returnDate: "2027-01-10",
      contact: { name: "Retry Guest", phone: "0822223333" },
      passengers: [
        { fullName: "Retry Guest", idNumber: "P1111111", nationality: "TH" },
        { fullName: "Retry Guest 2", idNumber: "P2222222", nationality: "TH" },
      ],
      pdpaAccepted: true,
      idempotencyKey: key,
    });
    expect(retry.code).toBe(first.code);
    expect(await bookings.bookedPaxOnFlight(db.today(), "FD3102")).toBe(2);
  });

  it("triggers resort LINE Arrival Sync with villa & pontoon protocol", async () => {
    const b = await createPaidBooking();
    const res = await autoOps.triggerResortArrivalSync(b.code, "12:45");
    expect(res.message).toContain("Villa 4");
    expect(res.message).toContain("12:45");
    expect(res.message).toContain("เรือรีสอร์ตรับหน้าโป๊ะ");
    expect(res.booking.automation?.arrivalSyncSentAt).toBeDefined();
  });

  it("computes Validation Gate 2 metrics and Route Telemetry summary", async () => {
    const b = await createPaidBooking();
    await bookings.checkInBooking(b.code, "pier", "Host");
    await bookings.checkInBooking(b.code, "beach", "Host");
    const m = await autoOps.validationGateMetrics();
    expect(m.paymentProvider).toBe("stripe");
    expect(m.paidPax).toBe(2);
    expect(m.grossRevenueThb).toBe(6800);
    expect(m.completionRatePct).toBe(100);
    expect(m.leanBreakEvenPax).toBeGreaterThan(20);

    const t = await autoOps.telemetrySummary();
    expect(t.configured.cutoff).toBe("09:15");
    expect(t.dynamicRecommendation.recommendedCutoff).toBe("09:15");
  });

  it("R-14: accepts an offline tap time within 48 h, ignores future or stale ones", () => {
    const now = Date.parse("2026-12-09T10:00:00.000Z");
    expect(autoOps.tapTime("2026-12-09T09:40:00.000Z", now)).toBe("2026-12-09T09:40:00.000Z");
    expect(autoOps.tapTime("2026-12-09T10:30:00.000Z", now)).toBeUndefined();
    expect(autoOps.tapTime("2026-12-06T10:00:00.000Z", now)).toBeUndefined();
    expect(autoOps.tapTime("not-a-date", now)).toBeUndefined();
    expect(autoOps.tapTime(undefined, now)).toBeUndefined();
  });
});
