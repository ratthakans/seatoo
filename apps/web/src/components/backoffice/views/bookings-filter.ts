import { addDays } from "@seatoo/domain/clock";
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

/** P-22 · the default admin list only loads trips that hadn't finished this many days ago. */
export const RECENT_DAYS = 30;
/** P-22 · typed text this long (trimmed) is searched on the server across every booking. */
export const SERVER_SEARCH_MIN = 3;
/** P-22 · GET /api/v1/ops/bookings returns at most this many rows when `q` is given. */
export const SERVER_SEARCH_CAP = 50;

/** `from` for the default list: today (Bangkok) minus RECENT_DAYS. */
export function recentFrom(today: string): string {
  return addDays(today, -RECENT_DAYS);
}

/** The `q` to send to the server, or null to filter the recent list locally instead. */
export function serverSearchQuery(query: string): string | null {
  const q = query.trim();
  if (q.length < SERVER_SEARCH_MIN) return null;
  // A phone number is only searched on the server from 4 digits ("081" would find nothing there).
  if (/^[\d\s+()-]+$/.test(q) && q.replace(/\D/g, "").length < 4) return null;
  return q;
}

/**
 * P-22 · what the Bookings tab shows. A server search already matched the text (incl. passenger
 * names and any phone format), so only the status filter applies on top; otherwise the recent list
 * gets the local text + status filter. `capped` = the server search hit its row cap.
 */
export function bookingsView<R extends SearchableRow>(
  recent: R[],
  searched: R[] | null,
  query: string,
  status: ConciergeStatus | "all",
): { rows: R[]; source: "server" | "recent"; capped: boolean } {
  if (serverSearchQuery(query) !== null && searched !== null) {
    return { rows: filterBookings(searched, "", status), source: "server", capped: searched.length >= SERVER_SEARCH_CAP };
  }
  return { rows: filterBookings(recent, query, status), source: "recent", capped: false };
}
