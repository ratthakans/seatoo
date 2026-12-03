import { describe, expect, it } from "vitest";
import type { ConciergeStatus } from "@seatoo/domain/concierge";
import { SERVER_SEARCH_CAP, bookingsView, filterBookings, recentFrom, serverSearchQuery, type SearchableRow } from "./bookings-filter";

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

describe("P-22 · recent list and server search", () => {
  it("default list starts 30 days before today, across month and year ends", () => {
    expect(recentFrom("2026-12-03")).toBe("2026-11-03");
    expect(recentFrom("2027-01-15")).toBe("2026-12-16");
  });

  it("searches the server from 3 trimmed characters", () => {
    expect(serverSearchQuery("")).toBeNull();
    expect(serverSearchQuery(" ab ")).toBeNull();
    expect(serverSearchQuery(" abc ")).toBe("abc");
    expect(serverSearchQuery("0875556666")).toBe("0875556666");
    expect(serverSearchQuery("081")).toBeNull(); // phone needs 4 digits on the server: stay local
    expect(serverSearchQuery("+66 8")).toBeNull();
    expect(serverSearchQuery("0812")).toBe("0812");
  });

  it("under 3 characters filters the recent list locally", () => {
    const v = bookingsView(rows, null, "an", "all");
    expect(v.source).toBe("recent");
    expect(v.capped).toBe(false);
    expect(v.rows.map((r) => r.booking.code)).toEqual(["ST-BBB222"]);
  });

  it("keeps the recent list while the server search hasn't answered yet", () => {
    expect(bookingsView(rows, null, "anna", "all")).toEqual({ rows: [rows[1]], source: "recent", capped: false });
  });

  it("shows server results as-is (no second text filter), with the status filter on top", () => {
    // The server matched a passenger name the local filter can't see.
    const hit = [rows[0], rows[2]];
    const v = bookingsView(rows, hit, "passenger x", "all");
    expect(v.source).toBe("server");
    expect(v.rows.map((r) => r.booking.code)).toEqual(["ST-AAA111", "ST-CCC333"]);
    expect(bookingsView(rows, hit, "passenger x", "completed").rows.map((r) => r.booking.code)).toEqual(["ST-CCC333"]);
  });

  it("flags a search that hit the server cap", () => {
    const many = Array.from({ length: SERVER_SEARCH_CAP }, (_, i) =>
      row(`ST-${String(i).padStart(6, "0")}`, "Same Name", "66800000000", "confirmed", "2026-12-10"),
    );
    expect(bookingsView([], many, "same", "all").capped).toBe(true);
    expect(bookingsView([], many.slice(1), "same", "all").capped).toBe(false);
  });
});
