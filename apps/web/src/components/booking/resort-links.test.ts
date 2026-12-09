import { describe, expect, it } from "vitest";
import { CONCIERGE } from "@seatoo/domain/concierge";
import * as links from "./resort-links";
import { bookingBarHref, DEFAULT_PAX, directBookingHref, parsePrefill } from "./resort-links";

describe("R-10: no unsigned resort is offered as a partner", () => {
  it("exports no partner-resort list or /r/<resort> link builder", () => {
    expect(Object.keys(links)).not.toContain("PARTNER_RESORTS");
    expect(Object.keys(links)).not.toContain("PARTNER_RESORT_CARDS");
    expect(Object.keys(links)).not.toContain("resortBookingHref");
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

describe("directBookingHref", () => {
  it("carries flight, date and travellers to /book", () => {
    expect(directBookingHref({ flight: "fd3102", date: "2030-01-15", pax: 4 })).toBe("/book?flight=FD3102&date=2030-01-15&pax=4");
  });

  it("omits empty or invalid params", () => {
    expect(directBookingHref()).toBe("/book");
    expect(directBookingHref({ flight: "", date: "nope" })).toBe("/book");
    expect(directBookingHref({ pax: 0 })).toBe("/book");
    expect(directBookingHref({ pax: 99 })).toBe("/book");
  });
});

describe("bookingBarHref", () => {
  it("always goes to /book with the flight, date and travellers (R-10)", () => {
    expect(bookingBarHref({ flight: " fd 3102", date: "2030-01-15" })).toBe("/book?flight=FD3102&date=2030-01-15");
    expect(bookingBarHref({ flight: "FD3102", date: "2030-01-15", pax: 3 })).toBe("/book?flight=FD3102&date=2030-01-15&pax=3");
  });

  it("still goes to /book when flight or date are left empty", () => {
    expect(bookingBarHref({ flight: "", date: "" })).toBe("/book");
    expect(bookingBarHref({ pax: 2 })).toBe("/book?pax=2");
  });
});
