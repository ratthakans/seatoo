import { describe, expect, it } from "vitest";
import {
  CONCIERGE,
  connectionCutoff,
  eligibilityFor,
  eligibleFlights,
  guestTotal,
  inboundMinFlightTime,
  isReturnFlightEligible,
  seatsLeftOnFlight,
} from "./concierge";
import { RETURN_FLIGHTS } from "./schedule";
import { allowedNextStatuses, canTransition, overnightWithinCap } from "./guarantee";

describe("connection cutoff (outbound + inbound v8.0)", () => {
  it("13:30 boat → 09:15 cutoff", () => {
    expect(connectionCutoff("13:30")).toBe("09:15");
  });
  it("has 5 eligible morning flights landing ≤ 09:15 (v8.0 bottleneck)", () => {
    const ok = eligibleFlights().filter((f) => f.eligibility.eligible);
    expect(ok).toHaveLength(5);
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
  it("inbound cutoff: 09:30 boat requires HDY flight ≥ 15:30; all listed return flights comply", () => {
    expect(inboundMinFlightTime("09:30")).toBe("15:30");
    expect(inboundMinFlightTime("11:30")).toBe("17:30");
    expect(inboundMinFlightTime("13:30")).toBe("19:30");
    expect(isReturnFlightEligible("09:30", "15:10")).toBe(false);
    expect(isReturnFlightEligible("09:30", "15:30")).toBe(true);
    for (const f of RETURN_FLIGHTS) {
      expect(isReturnFlightEligible(f.recommendedBoat, f.departHdy)).toBe(true);
    }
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

describe("R-21 same-day cutoff", () => {
  it("closes today's booking 2 h before the flight lands; other days are open", async () => {
    const { tooLateToday } = await import("./concierge");
    expect(tooLateToday("2026-12-09", "2026-12-09", "05:59", "08:05")).toBe(false);
    expect(tooLateToday("2026-12-09", "2026-12-09", "06:06", "08:05")).toBe(true);
    expect(tooLateToday("2026-12-09", "2026-12-09", "15:00", "08:05")).toBe(true);
    expect(tooLateToday("2026-12-10", "2026-12-09", "23:00", "08:05")).toBe(false);
  });
});
