import { label, strings, type Lang } from "@seatoo/design-tokens";
import type { components } from "@/lib/api-types";

/**
 * X-2 · Data helpers for the driver view: GET /api/v1/driver/runs (roles driver, admin).
 * The server builds the runs from confirmed Concierge bookings — the view only groups and shows them.
 */

export type DriverRun = components["schemas"]["DriverRun"];
export type DriverRunBooking = components["schemas"]["DriverRunBooking"];
export type DriverRunsResponse = { date: string; runs: DriverRun[]; pax: number };

export const driverRunsUrl = (date: string) => `/api/v1/driver/runs?date=${encodeURIComponent(date)}`;

/** Airport → pier runs first (earliest boat first), then pier → airport (boat not chosen yet last). */
export function splitRuns(runs: readonly DriverRun[]) {
  const byBoat = (a: DriverRun, b: DriverRun) => (a.boat ?? "99:99").localeCompare(b.boat ?? "99:99");
  return {
    toPier: runs.filter((r) => r.direction === "to_pier").sort(byBoat),
    toAirport: runs.filter((r) => r.direction === "to_airport").sort(byBoat),
  };
}

/** Guarantee status word from the tokens; null when the server sent no status (or one with no token). */
export function guaranteeStatusText(status: string | null, lang: Lang): string | null {
  if (!status || !(`guarantee.${status}` in strings)) return null;
  return label(`guarantee.${status}`, lang);
}
