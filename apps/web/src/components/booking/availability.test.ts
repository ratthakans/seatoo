import { describe, expect, it } from "vitest";
import { canBookFlight, RECHECK_FLIGHT_ERRORS } from "./availability";
import type { FlightAvailability } from "./concierge-api";

const ok = { eligibility: { eligible: true, flightCode: "FD3102" }, seatsLeft: 4 } as Pick<
  FlightAvailability,
  "eligibility" | "seatsLeft" | "tooLateToday"
>;

describe("canBookFlight (R-21)", () => {
  it("needs an eligible flight with seats that isn't too late today", () => {
    expect(canBookFlight(ok)).toBe(true);
    expect(canBookFlight({ ...ok, tooLateToday: false })).toBe(true);
    expect(canBookFlight({ ...ok, tooLateToday: true })).toBe(false);
    expect(canBookFlight({ ...ok, seatsLeft: 0 })).toBe(false);
    expect(canBookFlight({ ...ok, eligibility: { ...ok.eligibility, eligible: false } })).toBe(false);
    expect(canBookFlight(null)).toBe(false);
  });

  it("too_late_today sends the guest back to pick the flight again", () => {
    expect(RECHECK_FLIGHT_ERRORS.has("too_late_today")).toBe(true);
  });
});
