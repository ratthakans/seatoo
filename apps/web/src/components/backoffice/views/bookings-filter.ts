import { canonicalPhone } from "@seatoo/domain/phone";
import type { ConciergeStatus } from "@seatoo/domain/concierge";

/** Statuses the ops Bookings tab can filter on (same words as `booking.*` in design tokens). */
export const BOOKING_STATUSES: ConciergeStatus[] = ["pending_payment", "confirmed", "completed", "cancelled"];

/** The parts of an ops row the Bookings search looks at. */
export interface SearchableRow {
  booking: { code: string; status: ConciergeStatus; contact: { name: string; phone: string } };
  trip: { date: string };
}

/**
 * X-1b · Ops Bookings tab: filter by status ("all" = every status) and search by booking code,
 * guest name or phone (0812…, +66 81… and 66812… all match the same line). Newest trip first.
 */
export function filterBookings<R extends SearchableRow>(rows: R[], query: string, status: ConciergeStatus | "all"): R[] {
  const q = query.trim().toLowerCase();
  const digits = q.replace(/\D/g, "");
  // A Thai local number typed with its leading 0 matches the stored 66… form.
  const phoneNeedle = digits.length >= 3 ? (digits.startsWith("0") ? digits.slice(1) : digits) : "";
  return rows
    .filter((r) => status === "all" || r.booking.status === status)
    .filter((r) => {
      if (!q) return true;
      if (r.booking.code.toLowerCase().includes(q)) return true;
      if (r.booking.contact.name.toLowerCase().includes(q)) return true;
      return phoneNeedle !== "" && canonicalPhone(r.booking.contact.phone).includes(phoneNeedle);
    })
    .sort((a, b) => b.trip.date.localeCompare(a.trip.date) || a.booking.code.localeCompare(b.booking.code));
}
