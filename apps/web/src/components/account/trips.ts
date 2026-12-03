import type { PublicBooking } from "@seatoo/domain/concierge";

type StatusFields = Pick<PublicBooking, "status" | "cancelReason">;

/**
 * Key into `@seatoo/design-tokens` strings for a booking's status pill.
 * An unpaid booking that timed out shows as "expired", not "cancelled".
 */
export function bookingStatusKey(b: StatusFields): string {
  if (b.status === "cancelled" && b.cancelReason === "payment_timeout") return "booking.expired";
  return `booking.${b.status}`;
}

type TripFields = Pick<PublicBooking, "status" | "date" | "returnDate" | "createdAt">;

/**
 * Split a guest's bookings into upcoming and past.
 * Upcoming = not cancelled, not completed, and the return date is today or later (YYYY-MM-DD, Bangkok date).
 * Upcoming is soonest first; past is most recent first.
 */
export function groupTrips<T extends TripFields>(bookings: T[], today: string): { upcoming: T[]; past: T[] } {
  const upcoming: T[] = [];
  const past: T[] = [];
  for (const b of bookings) {
    const done = b.status === "cancelled" || b.status === "completed" || b.returnDate < today;
    (done ? past : upcoming).push(b);
  }
  upcoming.sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
  past.sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  return { upcoming, past };
}

/** Today's date in Asia/Bangkok as YYYY-MM-DD. */
export function bangkokToday(now: Date = new Date()): string {
  return new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

/** Normalise a typed booking code for `/booking/[code]`; empty string when nothing usable was typed. */
export function normaliseCode(input: string): string {
  return input.replace(/[^a-z0-9-]/gi, "").toUpperCase();
}
