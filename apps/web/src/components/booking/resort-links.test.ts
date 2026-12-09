import { describe, expect, it } from "vitest";
import { findStay } from "@seatoo/domain/catalog";
import { CONCIERGE } from "@seatoo/domain/concierge";
import {
  bookingBarHref,
  DEFAULT_PAX,
  DIRECT_RESORT_VALUE,
  PARTNER_RESORT_CARDS,
  PARTNER_RESORTS,
  parsePrefill,
  resortBookingHref,
} from "./resort-links";

describe("PARTNER_RESORTS", () => {
  it("lists only resorts that /r/[slug] can open", () => {
    expect(PARTNER_RESORTS.length).toBeGreaterThan(0);
    for (const r of PARTNER_RESORTS) expect(findStay(r.slug)).toBeTruthy();
  });

  it("exposes no cost or commission fields", () => {
    for (const r of PARTNER_RESORTS) expect(Object.keys(r).sort()).toEqual(["beach", "name", "slug"]);
  });
});

describe("PARTNER_RESORT_CARDS", () => {
  it("has a card for every partner resort, in the same order", () => {
    expect(PARTNER_RESORT_CARDS.map((r) => r.slug)).toEqual(PARTNER_RESORTS.map((r) => r.slug));
  });

  it("carries only public fields — no room price, cost, commission or made-up rating (GL-1)", () => {
    for (const r of PARTNER_RESORT_CARDS) {
      expect(Object.keys(r).sort()).toEqual(["beach", "image", "name", "slug", "summary"]);
      expect(r.image).toMatch(/^\/images\/.+\.jpg$/);
    }
  });
});

describe("parsePrefill", () => {
  it("normalises the flight code and keeps a valid date", () => {
    expect(parsePrefill({ flight: " fd 3102 ", date: "2030-01-15" })).toEqual({ flight: "FD3102", date: "2030-01-15", pax: 2 });
  });

  it("drops malformed values", () => {
    expect(parsePrefill({ flight: "<script>", date: "2030-02-31" })).toEqual({ flight: "", date: "", pax: 2 });
    expect(parsePrefill({ flight: "F", date: "tomorrow" })).toEqual({ flight: "", date: "", pax: 2 });
    expect(parsePrefill({})).toEqual({ flight: "", date: "", pax: 2 });
  });

  it("drops a date before the minimum", () => {
    expect(parsePrefill({ date: "2030-01-14" }, "2030-01-15").date).toBe("");
    expect(parsePrefill({ date: "2030-01-15" }, "2030-01-15").date).toBe("2030-01-15");
  });

  it("takes the first value of repeated params", () => {
    expect(parsePrefill({ flight: ["SL780", "FD3102"], date: ["2030-03-01"] })).toEqual({ flight: "SL780", date: "2030-03-01", pax: 2 });
  });

  it("reads a valid ?pax= (W-6)", () => {
    expect(DEFAULT_PAX).toBe(2);
    expect(parsePrefill({ pax: "4" }).pax).toBe(4);
    expect(parsePrefill({ pax: " 1 " }).pax).toBe(1);
    expect(parsePrefill({ pax: String(CONCIERGE.maxPaxPerBooking) }).pax).toBe(CONCIERGE.maxPaxPerBooking);
    expect(parsePrefill({ pax: ["3", "5"] }).pax).toBe(3);
    expect(parsePrefill({ pax: 5 }).pax).toBe(5);
  });

  it("falls back to 2 travellers when ?pax= is out of range", () => {
    expect(parsePrefill({ pax: "0" }).pax).toBe(2);
    expect(parsePrefill({ pax: String(CONCIERGE.maxPaxPerBooking + 1) }).pax).toBe(2);
    expect(parsePrefill({ pax: "99" }).pax).toBe(2);
    expect(parsePrefill({ pax: -1 }).pax).toBe(2);
  });

  it("falls back to 2 travellers when ?pax= is garbage", () => {
    for (const pax of ["", "abc", "4.5", "3e1", "+4", "4 people", "0x4", "<script>", "Infinity", "NaN"]) {
      expect(parsePrefill({ pax }).pax, pax).toBe(2);
    }
    expect(parsePrefill({ pax: 2.5 }).pax).toBe(2);
    expect(parsePrefill({ pax: Number.NaN }).pax).toBe(2);
    expect(parsePrefill({ pax: null }).pax).toBe(2);
  });
});

describe("resortBookingHref", () => {
  it("carries flight and date", () => {
    expect(resortBookingHref("akira-lipe", { flight: "fd3102", date: "2030-01-15" })).toBe("/r/akira-lipe?flight=FD3102&date=2030-01-15");
  });

  it("omits empty or invalid params", () => {
    expect(resortBookingHref("mali-resort")).toBe("/r/mali-resort");
    expect(resortBookingHref("mali-resort", { flight: "", date: "nope" })).toBe("/r/mali-resort");
    expect(resortBookingHref("mali-resort", { pax: 0 })).toBe("/r/mali-resort");
    expect(resortBookingHref("mali-resort", { pax: 99 })).toBe("/r/mali-resort");
  });

  it("carries travellers when given (W-6)", () => {
    expect(resortBookingHref("akira-lipe", { flight: "FD3102", date: "2030-01-15", pax: 4 })).toBe(
      "/r/akira-lipe?flight=FD3102&date=2030-01-15&pax=4",
    );
  });
});

describe("bookingBarHref", () => {
  it("goes to the picked resort with the flight, date and travellers", () => {
    expect(bookingBarHref({ resort: "akira-lipe", flight: " fd 3102", date: "2030-01-15" })).toBe(
      "/r/akira-lipe?flight=FD3102&date=2030-01-15",
    );
    expect(bookingBarHref({ resort: "akira-lipe", flight: "FD3102", date: "2030-01-15", pax: 3 })).toBe(
      "/r/akira-lipe?flight=FD3102&date=2030-01-15&pax=3",
    );
  });

  it("still goes to the resort when flight or date are left empty", () => {
    expect(bookingBarHref({ resort: "mali-resort", flight: "", date: "" })).toBe("/r/mali-resort");
  });

  it("supports direct booking for other Koh Lipe stays", () => {
    expect(bookingBarHref({ resort: DIRECT_RESORT_VALUE, flight: "fd3102", date: "2030-01-15", pax: 2 })).toBe(
      "/book?flight=FD3102&date=2030-01-15&pax=2",
    );
    expect(bookingBarHref({ resort: DIRECT_RESORT_VALUE })).toBe("/book");
  });

  it("needs a known partner resort", () => {
    expect(bookingBarHref({ resort: "" })).toBeNull();
    expect(bookingBarHref({ resort: "not-a-resort", flight: "FD3102" })).toBeNull();
  });
});
