/**
 * Links into the resort booking page `/r/[slug]` (W-4).
 * The resort list is the partner stays on Koh Lipe from @seatoo/domain — the same list `/r/[slug]`
 * resolves with `findStay()`. No eligibility here: `/r/[slug]` re-checks the flight with the API.
 */
import { RESORTS } from "@seatoo/domain/resorts";
import type { LText } from "@seatoo/domain/types";

export interface PartnerResort {
  slug: string;
  name: string;
  beach: LText;
}

/** Partner resorts a guest can book through (only public fields — no cost or commission). */
export const PARTNER_RESORTS: PartnerResort[] = RESORTS.filter((s) => s.destination === "koh-lipe").map((s) => ({
  slug: s.slug,
  name: s.name,
  beach: s.beach,
}));

/** What a resort photo card on the home page shows (W-5). Public fields only — no room price, cost or commission. */
export interface PartnerResortCard extends PartnerResort {
  summary: LText;
  image: string;
  rating: number;
  reviews: number;
}

export const PARTNER_RESORT_CARDS: PartnerResortCard[] = RESORTS.filter((s) => s.destination === "koh-lipe").map((s) => ({
  slug: s.slug,
  name: s.name,
  beach: s.beach,
  summary: s.summary,
  image: s.image,
  rating: s.rating,
  reviews: s.reviews,
}));

export interface BookingPrefill {
  flight: string;
  date: string;
}

const FLIGHT_RE = /^[A-Z0-9]{3,8}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function first(v: string | string[] | undefined | null): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

function isRealDate(d: string) {
  if (!DATE_RE.test(d)) return false;
  const parsed = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === d;
}

/**
 * Read `?flight=` and `?date=` safely. Anything malformed (or a date before `minDate`) is dropped
 * so the guest simply sees an empty field instead of an error.
 */
export function parsePrefill(
  params: { flight?: string | string[] | null; date?: string | string[] | null },
  minDate?: string,
): BookingPrefill {
  const flight = first(params.flight).replace(/\s+/g, "").toUpperCase();
  const date = first(params.date).trim();
  return {
    flight: FLIGHT_RE.test(flight) ? flight : "",
    date: isRealDate(date) && (!minDate || date >= minDate) ? date : "",
  };
}

/** `/r/<slug>` with the flight and date carried over when we have them. */
export function resortBookingHref(slug: string, prefill?: Partial<BookingPrefill>): string {
  const clean = parsePrefill({ flight: prefill?.flight, date: prefill?.date });
  const q = new URLSearchParams();
  if (clean.flight) q.set("flight", clean.flight);
  if (clean.date) q.set("date", clean.date);
  const qs = q.toString();
  return `/r/${encodeURIComponent(slug)}${qs ? `?${qs}` : ""}`;
}

/**
 * Where the home booking bar sends the guest (W-5): `/r/<resort>?flight=…&date=…`, or `null` until a
 * resort is picked. Travellers are not carried: `/r/[resort]` does not read `?pax=` (the guest sets it there).
 */
export function bookingBarHref(values: { resort: string; flight?: string; date?: string }): string | null {
  const slug = values.resort.trim();
  if (!PARTNER_RESORTS.some((r) => r.slug === slug)) return null;
  return resortBookingHref(slug, { flight: values.flight, date: values.date });
}
