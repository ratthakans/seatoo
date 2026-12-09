import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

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
    // R-21: these tests book today's FD3102, so run them early in the Bangkok morning
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-09T05:00:00+07:00"));
    fs.rmSync(path.join(process.env.SEATOO_DB_DIR!, "seatoo-db.json"), { force: true });
    db.resetDbCacheForTests();
  });
  afterEach(() => vi.useRealTimers());

  it("A2: 'can't find my driver' works with the code alone on the trip day; met_driver still needs proof", async () => {
    const b = await createPaidBooking();
    const help = await autoOps.recordGuestGateFeedback(b.code, "needs_help", {});
    expect(help.owner).toBe(false);
    expect((await bookings.getBooking(b.code))!.telemetry?.guestNeedsHelpAt).toBeTruthy();
    await expect(autoOps.recordGuestGateFeedback(b.code, "met_driver", {})).rejects.toThrow("phone_mismatch");
    expect((await autoOps.recordGuestGateFeedback(b.code, "met_driver", { phone: "+66 81 234 5678" })).owner).toBe(true);
  });

  it("A2: paid too late for today's van → not confirmed, refund flagged", async () => {
    const b = await bookings.createConciergeBooking({
      flightCode: "FD3102",
      date: db.today(),
      returnDate: "2027-01-10",
      contact: { name: "Late Payer", phone: "0899999999" },
      passengers: [{ fullName: "Late Payer", idNumber: "P5555555", nationality: "INTL" }],
      pdpaAccepted: true,
    });
    vi.setSystemTime(new Date("2026-12-09T06:20:00+07:00")); // FD3102 lands 08:05 → under 2 h
    const paid = (await bookings.markBookingPaid(b.code, "card", "pi_late"))!;
    expect(paid.status).toBe("cancelled");
    expect(paid.cancelReason).toBe("too_late_today");
    expect(paid.payment).toMatchObject({ lateRefundRequired: true, refundReason: "too_late_today" });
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

  it("R-22: a second paid charge on a paid booking is recorded for refund, not ignored", async () => {
    const b = await createPaidBooking(); // paid with pi_test_123
    await bookings.markBookingPaid(b.code, "promptpay", "pi_test_456");
    await bookings.markBookingPaid(b.code, "promptpay", "pi_test_456"); // webhook + return page: once only
    await bookings.markBookingPaid(b.code, "card", "pi_test_123"); // the first charge again: not a duplicate
    const after = (await bookings.getBooking(b.code))!;
    expect(after.status).toBe("confirmed");
    expect(after.payment?.chargeId).toBe("pi_test_123");
    expect(after.payment?.duplicateCharges?.map((d) => d.chargeId)).toEqual(["pi_test_456"]);
  });

  it("R-20: after the van goes to another driver, the old link can't see or record the trip", async () => {
    const b = await createPaidBooking();
    const first = await autoOps.assignDispatch(b.code, { driverName: "Somchai", vanPlate: "AB 1", notifyGuest: false }, "ops");
    await autoOps.assignDispatch(b.code, { driverName: "Anan", vanPlate: "CD 2", notifyGuest: false }, "ops");
    await expect(autoOps.getDriverMagicRun(first.magicToken)).rejects.toMatchObject({ code: "link_replaced" });
    const oldLink = autoOps.verifyDriverMagicToken(first.magicToken)!;
    await expect(autoOps.recordDriverEvent(b.code, "arrived_pier", oldLink.driverName, undefined, oldLink)).rejects.toMatchObject({
      code: "link_replaced",
    });
    const after = (await bookings.getBooking(b.code))!;
    expect(after.telemetry?.pierArrivedAt).toBeUndefined();
  });

  it("R-20: a driver link only works for the driver who has the van now", () => {
    const tok = autoOps.createDriverMagicToken("ST-ABC", "Somchai", Date.now(), "drv-1");
    const link = autoOps.verifyDriverMagicToken(tok)!;
    expect(link).toMatchObject({ bookingCode: "ST-ABC", driverName: "Somchai", driverId: "drv-1" });
    expect(autoOps.linkMatchesDispatch(link, { driverId: "drv-1", driverName: "Somchai" })).toBe(true);
    expect(autoOps.linkMatchesDispatch(link, { driverId: "drv-2", driverName: "Somchai" })).toBe(false);
    const old = autoOps.verifyDriverMagicToken(autoOps.createDriverMagicToken("ST-ABC", "Somchai"))!;
    expect(autoOps.linkMatchesDispatch(old, { driverName: "somchai " })).toBe(true);
    expect(autoOps.linkMatchesDispatch(old, { driverName: "Anan" })).toBe(false);
    expect(autoOps.linkMatchesDispatch(old, undefined)).toBe(true);
  });
});
