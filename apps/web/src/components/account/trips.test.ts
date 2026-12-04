import { describe, expect, it } from "vitest";
import { colors, label, toneOf } from "@seatoo/design-tokens";
import { bangkokToday, bookingStatusKey, bookingStatusTone, groupTrips, guideTrip, normaliseCode } from "./trips";

const b = (code: string, status: string, date: string, returnDate: string, cancelReason?: "payment_timeout" | "ops" | "refunded") =>
  ({ code, status, date, returnDate, createdAt: `${date}T00:00:00Z`, cancelReason }) as {
    code: string;
    status: "pending_payment" | "confirmed" | "completed" | "cancelled";
    date: string;
    returnDate: string;
    createdAt: string;
    cancelReason?: "payment_timeout" | "ops" | "refunded";
  };

describe("bookingStatusKey", () => {
  it("maps statuses to design-token keys", () => {
    expect(bookingStatusKey({ status: "confirmed" })).toBe("booking.confirmed");
    expect(bookingStatusKey({ status: "pending_payment" })).toBe("booking.pending_payment");
    expect(bookingStatusKey({ status: "cancelled", cancelReason: "ops" })).toBe("booking.cancelled");
  });

  it("shows a timed-out unpaid booking as expired", () => {
    const key = bookingStatusKey({ status: "cancelled", cancelReason: "payment_timeout" });
    expect(key).toBe("booking.expired");
    expect(label(key, "en")).toBe("Expired");
  });

  it("shows a refunded booking as refunded, in a neutral colour", () => {
    const b = { status: "cancelled", cancelReason: "refunded" } as const;
    const key = bookingStatusKey(b);
    expect(key).toBe("booking.refunded");
    expect(label(key, "en")).toBe("Refunded");
    expect(label(key, "th")).toBe("คืนเงินแล้ว");
    expect(bookingStatusTone(b)).toBe(colors.muted);
    expect(bookingStatusTone(b)).not.toBe(toneOf("booking", "cancelled"));
    expect(bookingStatusTone({ status: "cancelled", cancelReason: "ops" })).toBe(toneOf("booking", "cancelled"));
  });

  it("every key exists in the design tokens", () => {
    for (const status of ["pending_payment", "confirmed", "completed", "cancelled"] as const) {
      const key = bookingStatusKey({ status });
      expect(label(key, "th")).not.toBe(key);
    }
  });
});

describe("groupTrips", () => {
  const today = "2026-12-10";
  const list = [
    b("PAST", "confirmed", "2026-12-01", "2026-12-04"),
    b("SOON", "confirmed", "2026-12-12", "2026-12-15"),
    b("NOW", "confirmed", "2026-12-08", "2026-12-10"),
    b("UNPAID", "pending_payment", "2026-12-20", "2026-12-23"),
    b("CANC", "cancelled", "2026-12-25", "2026-12-28", "payment_timeout"),
    b("ISLAND", "completed", "2026-12-09", "2026-12-12"),
    b("DONE", "completed", "2026-12-04", "2026-12-07"),
  ];

  it("splits upcoming and past", () => {
    const { upcoming, past } = groupTrips(list, today);
    // ISLAND: checked in on Koh Lipe, return still ahead → upcoming (P-18).
    expect(upcoming.map((x) => x.code)).toEqual(["NOW", "ISLAND", "SOON", "UNPAID"]);
    expect(past.map((x) => x.code)).toEqual(["CANC", "DONE", "PAST"]);
  });

  it("handles an empty list", () => {
    expect(groupTrips([], today)).toEqual({ upcoming: [], past: [] });
  });
});

describe("helpers", () => {
  it("bangkokToday rolls over at Bangkok midnight", () => {
    expect(bangkokToday(new Date("2026-12-03T16:59:00Z"))).toBe("2026-12-03");
    expect(bangkokToday(new Date("2026-12-03T17:00:00Z"))).toBe("2026-12-04");
  });

  it("normaliseCode cleans typed codes", () => {
    expect(normaliseCode(" se-ab12 ")).toBe("SE-AB12");
    expect(normaliseCode("../x")).toBe("X");
    expect(normaliseCode("  ")).toBe("");
  });
});

describe("guideTrip (V-5)", () => {
  it("picks the soonest paid upcoming trip, skipping unpaid ones", () => {
    const list = [
      b("ST-A", "pending_payment", "2026-12-10", "2026-12-12"),
      b("ST-B", "confirmed", "2026-12-11", "2026-12-13"),
      b("ST-C", "completed", "2026-12-12", "2026-12-14"),
    ];
    expect(guideTrip(list)?.code).toBe("ST-B");
    expect(guideTrip([list[2]])?.code).toBe("ST-C");
  });

  it("is undefined when no upcoming trip is paid", () => {
    expect(guideTrip([b("ST-A", "pending_payment", "2026-12-10", "2026-12-12")])).toBeUndefined();
    expect(guideTrip([])).toBeUndefined();
  });
});
