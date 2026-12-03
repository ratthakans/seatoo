import { describe, expect, it } from "vitest";
import { findStay } from "@seatoo/domain/catalog";
import { PARTNER_RESORTS, parsePrefill, resortBookingHref } from "./resort-links";

describe("PARTNER_RESORTS", () => {
  it("lists only resorts that /r/[slug] can open", () => {
    expect(PARTNER_RESORTS.length).toBeGreaterThan(0);
    for (const r of PARTNER_RESORTS) expect(findStay(r.slug)).toBeTruthy();
  });

  it("exposes no cost or commission fields", () => {
    for (const r of PARTNER_RESORTS) expect(Object.keys(r).sort()).toEqual(["beach", "name", "slug"]);
  });
});

describe("parsePrefill", () => {
  it("normalises the flight code and keeps a valid date", () => {
    expect(parsePrefill({ flight: " fd 3102 ", date: "2030-01-15" })).toEqual({ flight: "FD3102", date: "2030-01-15" });
  });

  it("drops malformed values", () => {
    expect(parsePrefill({ flight: "<script>", date: "2030-02-31" })).toEqual({ flight: "", date: "" });
    expect(parsePrefill({ flight: "F", date: "tomorrow" })).toEqual({ flight: "", date: "" });
    expect(parsePrefill({})).toEqual({ flight: "", date: "" });
  });

  it("drops a date before the minimum", () => {
    expect(parsePrefill({ date: "2030-01-14" }, "2030-01-15").date).toBe("");
    expect(parsePrefill({ date: "2030-01-15" }, "2030-01-15").date).toBe("2030-01-15");
  });

  it("takes the first value of repeated params", () => {
    expect(parsePrefill({ flight: ["SL780", "FD3102"], date: ["2030-03-01"] })).toEqual({ flight: "SL780", date: "2030-03-01" });
  });
});

describe("resortBookingHref", () => {
  it("carries flight and date", () => {
    expect(resortBookingHref("akira-lipe", { flight: "fd3102", date: "2030-01-15" })).toBe("/r/akira-lipe?flight=FD3102&date=2030-01-15");
  });

  it("omits empty or invalid params", () => {
    expect(resortBookingHref("mali-resort")).toBe("/r/mali-resort");
    expect(resortBookingHref("mali-resort", { flight: "", date: "nope" })).toBe("/r/mali-resort");
  });
});
