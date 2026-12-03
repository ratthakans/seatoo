import { describe, expect, it } from "vitest";
import type { ConciergeStatus } from "@seatoo/domain/concierge";
import { filterBookings, type SearchableRow } from "./bookings-filter";

const row = (code: string, name: string, phone: string, status: ConciergeStatus, date: string): SearchableRow => ({
  booking: { code, status, contact: { name, phone } },
  trip: { date },
});

const rows = [
  row("ST-AAA111", "Somchai Jaidee", "66812345678", "confirmed", "2026-12-10"),
  row("ST-BBB222", "Anna Smith", "+44 7700 900123", "cancelled", "2026-12-12"),
  row("ST-CCC333", "Nok Sukjai", "66899990000", "completed", "2026-12-01"),
];

describe("X-1b · filterBookings", () => {
  it("lists every status, newest trip first", () => {
    expect(filterBookings(rows, "", "all").map((r) => r.booking.code)).toEqual(["ST-BBB222", "ST-AAA111", "ST-CCC333"]);
  });

  it("filters by status", () => {
    expect(filterBookings(rows, "", "confirmed").map((r) => r.booking.code)).toEqual(["ST-AAA111"]);
    expect(filterBookings(rows, "", "pending_payment")).toEqual([]);
  });

  it("searches by code and name, ignoring case", () => {
    expect(filterBookings(rows, "ccc", "all").map((r) => r.booking.code)).toEqual(["ST-CCC333"]);
    expect(filterBookings(rows, "anna", "all").map((r) => r.booking.code)).toEqual(["ST-BBB222"]);
  });

  it("matches a Thai phone typed as 08…, +66 8… or a partial number", () => {
    for (const q of ["0812345678", "+66 81 234 5678", "081234", "2345678"]) {
      expect(
        filterBookings(rows, q, "all").map((r) => r.booking.code),
        q,
      ).toEqual(["ST-AAA111"]);
    }
  });

  it("combines search and status", () => {
    expect(filterBookings(rows, "anna", "confirmed")).toEqual([]);
  });
});
