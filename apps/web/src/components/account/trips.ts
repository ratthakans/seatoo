import { toneOf } from "@seatoo/design-tokens";
import type { PublicBooking } from "@seatoo/domain/concierge";

type StatusFields = Pick<PublicBooking, "status" | "cancelReason">;

/**
 * Key into `@seatoo/design-tokens` strings for a booking's status pill.
 * An unpaid booking that timed out shows as "expired", and one ops refunded shows as "refunded" —
 * not a plain "cancelled". Used by the ticket (`/booking/[code]`) and `/account` alike.
 */
export function bookingStatusKey(b: StatusFields): string {
  if (b.status === "cancelled" && b.cancelReason === "payment_timeout") return "booking.expired";
  if (b.status === "cancelled" && b.cancelReason === "refunded") return "booking.refunded";
  return `booking.${b.status}`;
}

/**
 * Pill colour for a booking. A refunded booking is not an error, so it uses the neutral
 * `tone.booking.refunded` (muted) from design-tokens instead of cancelled red.
 */
export function bookingStatusTone(b: StatusFields): string {
  if (b.status === "cancelled" && b.cancelReason === "refunded") return toneOf("booking", "refunded");
  return toneOf("booking", b.status);
}

type TripFields = Pick<PublicBooking, "status" | "date" | "returnDate" | "createdAt">;

/**
 * Split a guest's bookings into upcoming and past.
 * Upcoming = not cancelled and the return date is today or later (YYYY-MM-DD, Bangkok date). A completed
 * booking (Host checked the guest in on Koh Lipe) stays upcoming until the return date: the trip home is
 * still ahead and the guest may still pick their return boat (P-18).
 * Upcoming is soonest first; past is most recent first.
 */
export function groupTrips<T extends TripFields>(bookings: T[], today: string): { upcoming: T[]; past: T[] } {
  const upcoming: T[] = [];
  const past: T[] = [];
  for (const b of bookings) {
    const done = b.status === "cancelled" || b.returnDate < today;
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

/**
 * V-5: the trip whose code goes into partner WhatsApp messages on /account's "what to do on Koh Lipe"
 * — the soonest upcoming trip that is paid (confirmed, or already checked in). Undefined = no guide.
 */
export function guideTrip<T extends Pick<PublicBooking, "status">>(upcoming: T[]): T | undefined {
  return upcoming.find((b) => b.status === "confirmed" || b.status === "completed");
}
