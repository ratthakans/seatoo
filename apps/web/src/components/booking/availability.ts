import type { FlightAvailability } from "./concierge-api";

/**
 * Whether the guest may go on with this flight + date. Reads only what `GET /api/v1/eligibility` decided:
 * eligible, seats left, and R-21 `tooLateToday` (today, and the flight lands too soon to send the van).
 */
export function canBookFlight<T extends Pick<FlightAvailability, "eligibility" | "seatsLeft" | "tooLateToday">>(
  avail: T | null | undefined,
): avail is T {
  return !!avail && avail.eligibility.eligible && avail.seatsLeft > 0 && !avail.tooLateToday;
}

/** Booking errors that mean "pick the flight again": send the guest back to step 1 and re-check. */
export const RECHECK_FLIGHT_ERRORS = new Set([
  "flight_quota_full",
  "lands_after_cutoff",
  "unknown_flight",
  "not_eligible",
  "too_late_today",
]);
