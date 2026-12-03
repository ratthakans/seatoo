import { describe, expect, it } from "vitest";
import { CONCIERGE, connectionCutoff, eligibilityFor, guestTotal, seatsLeftOnFlight } from "./concierge";
import { allowedNextStatuses, canTransition, overnightWithinCap } from "./guarantee";

describe("connection cutoff", () => {
  it("13:30 boat → 09:15 cutoff", () => {
    expect(connectionCutoff("13:30")).toBe("09:15");
  });
  it("flight landing after the last cutoff is not eligible", () => {
    const e = eligibilityFor("XX999", "09:45");
    expect(e.eligible).toBe(false);
    expect(e.reason).toBe("lands_after_cutoff");
  });
  it("flight landing before the cutoff gets a boat", () => {
    const e = eligibilityFor("XX998", "08:00");
    expect(e.eligible).toBe(true);
    expect(e.boat).toBeDefined();
  });
});

describe("price", () => {
  it("3,400 THB per person, round trip", () => {
    expect(CONCIERGE.pricePerPerson).toBe(3400);
    expect(guestTotal(2).total).toBe(6800);
    expect(guestTotal(99).pax).toBe(CONCIERGE.maxPaxPerBooking);
  });
  it("quota never goes negative", () => {
    expect(seatsLeftOnFlight(10)).toBe(0);
  });
});

describe("guarantee", () => {
  it("only allowed transitions", () => {
    expect(canTransition("on_track", "at_risk")).toBe(true);
    expect(canTransition("resolved", "at_risk")).toBe(false);
    expect(allowedNextStatuses("resolved")).toEqual([]);
  });
  it("overnight cap is 1,500 per room", () => {
    expect(overnightWithinCap(1500)).toBe(true);
    expect(overnightWithinCap(1501)).toBe(false);
  });
});
