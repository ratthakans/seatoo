import { AUTO_OPS_CONFIG } from "@seatoo/domain/concierge";
import type { DriverProfile } from "@seatoo/domain/types";
import type { OpsRow } from "./ops-bookings";

/**
 * R-3 · Gate 4 dispatch helpers (pure). The server (`PATCH /api/v1/ops/bookings/{code}/dispatch`)
 * decides whether a booking can be dispatched; these only shape what ops sees before pressing send.
 */

/** Suggested van pickup time = scheduled flight arrival + 45 min (baggage/deplane). Ops can change it. */
export function defaultVanTime(arrival: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(arrival.trim());
  if (!m) return arrival;
  const total = Number(m[1]) * 60 + Number(m[2]) + 45;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

/** Only active drivers can be chosen (inactive ones are hidden from the roster and the picker). */
export function activeDrivers(drivers: readonly DriverProfile[]): DriverProfile[] {
  return drivers.filter((d) => d.active !== false);
}

export type DispatchFilter = "today" | "tomorrow" | "upcoming";

/**
 * Dispatch queue: confirmed bookings travelling today or later (after any rebooking).
 * `today` (default) / `tomorrow` / `upcoming` (today and every later day). Earliest trip + flight first.
 */
export function dispatchQueue(rows: readonly OpsRow[], filter: DispatchFilter, today: string, tomorrow: string): OpsRow[] {
  return rows
    .filter((r) => r.booking.status === "confirmed" && r.trip.date >= today)
    .filter((r) => (filter === "today" ? r.trip.date === today : filter === "tomorrow" ? r.trip.date === tomorrow : true))
    .sort(
      (a, b) =>
        a.trip.date.localeCompare(b.trip.date) || a.booking.flight.scheduledArrival.localeCompare(b.booking.flight.scheduledArrival),
    );
}

/**
 * The driver pre-selected for a row: what ops picked, else the booking's current driver if still active.
 * No fallback to "the first driver" — ops must choose (R-3).
 */
export function chosenDriverId(picked: string | undefined, currentDriverId: string | undefined, drivers: readonly DriverProfile[]): string {
  if (picked !== undefined) return picked;
  if (currentDriverId && activeDrivers(drivers).some((d) => d.id === currentDriverId)) return currentDriverId;
  return "";
}

/** What the guest will get in the dispatch message (same fields the server sends). */
export interface DispatchPreview {
  guestName: string;
  sendTo: string;
  driverName: string;
  vanPlate: string;
  vanTime: string;
  pickupPoint: string;
}

export function dispatchPreview(row: OpsRow, driver: DriverProfile, vanTime: string): DispatchPreview {
  const b = row.booking;
  return {
    guestName: b.contact.name,
    sendTo: b.contact.whatsapp || b.contact.phone,
    driverName: driver.name,
    vanPlate: driver.vanPlate,
    vanTime: vanTime.trim(),
    pickupPoint: b.dispatch?.pickupPoint || AUTO_OPS_CONFIG.pickupGate,
  };
}

/** HH:MM (24h) check before anything is sent. */
export const isVanTime = (s: string) => /^([01]?\d|2[0-3]):[0-5]\d$/.test(s.trim());
