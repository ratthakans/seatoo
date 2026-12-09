/**
 * Links into the resort booking page `/r/[slug]` (W-4).
 * The resort list is the partner stays on Koh Lipe from @seatoo/domain — the same list `/r/[slug]`
 * resolves with `findStay()`. No eligibility here: `/r/[slug]` re-checks the flight with the API.
 */
import { CONCIERGE } from "@seatoo/domain/concierge";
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

/**
 * What a resort photo card on the home page shows (W-5). Public fields only — no room price, cost or commission,
 * and no star rating (GL-1: we have no verified resort reviews, so we show none).
 */
export interface PartnerResortCard extends PartnerResort {
  summary: LText;
  image: string;
}

export const PARTNER_RESORT_CARDS: PartnerResortCard[] = RESORTS.filter((s) => s.destination === "koh-lipe").map((s) => ({
  slug: s.slug,
  name: s.name,
  beach: s.beach,
  summary: s.summary,
  image: s.image,
}));

export interface BookingPrefill {
  flight: string;
  date: string;
  /** Travellers, 1..CONCIERGE.maxPaxPerBooking (W-6). */
  pax: number;
}

/** Travellers the booking page starts at when `?pax=` is missing or malformed. */
export const DEFAULT_PAX = 2;

type Param = string | string[] | undefined | null;

const FLIGHT_RE = /^[A-Z0-9]{3,8}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function first(v: Param): string {
  return (Array.isArray(v) ? v[0] : v) ?? "";
}

/** A whole number of travellers in 1..maxPaxPerBooking, or `null` when malformed or out of range. */
function readPax(v: Param | number): number | null {
  const raw = typeof v === "number" ? String(v) : first(v).trim();
  if (!/^\d{1,2}$/.test(raw)) return null;
  const n = Number(raw);
  return n >= 1 && n <= CONCIERGE.maxPaxPerBooking ? n : null;
}

function isRealDate(d: string) {
  if (!DATE_RE.test(d)) return false;
  const parsed = new Date(`${d}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === d;
}

/**
 * Read `?flight=`, `?date=` and `?pax=` safely. Anything malformed (or a date before `minDate`) is dropped
 * so the guest simply sees an empty field instead of an error; a bad `?pax=` falls back to DEFAULT_PAX.
 */
export function parsePrefill(params: { flight?: Param; date?: Param; pax?: Param | number }, minDate?: string): BookingPrefill {
  const flight = first(params.flight).replace(/\s+/g, "").toUpperCase();
  const date = first(params.date).trim();
  return {
    flight: FLIGHT_RE.test(flight) ? flight : "",
    date: isRealDate(date) && (!minDate || date >= minDate) ? date : "",
    pax: readPax(params.pax) ?? DEFAULT_PAX,
  };
}

/** `/r/<slug>` with the flight, date and travellers carried over when we have them. */
export function resortBookingHref(slug: string, prefill?: Partial<BookingPrefill>): string {
  const clean = parsePrefill({ flight: prefill?.flight, date: prefill?.date });
  const pax = prefill?.pax == null ? null : readPax(prefill.pax);
  const q = new URLSearchParams();
  if (clean.flight) q.set("flight", clean.flight);
  if (clean.date) q.set("date", clean.date);
  if (pax) q.set("pax", String(pax));
  const qs = q.toString();
  return `/r/${encodeURIComponent(slug)}${qs ? `?${qs}` : ""}`;
}

/** Value representing a direct booking for any non-partner stay on Koh Lipe (routes to `/book`). */
export const DIRECT_RESORT_VALUE = "__direct__";

/** `/book` with the flight, date and travellers carried over when we have them. */
export function directBookingHref(prefill?: Partial<BookingPrefill>): string {
  const clean = parsePrefill({ flight: prefill?.flight, date: prefill?.date });
  const pax = prefill?.pax == null ? null : readPax(prefill.pax);
  const q = new URLSearchParams();
  if (clean.flight) q.set("flight", clean.flight);
  if (clean.date) q.set("date", clean.date);
  if (pax) q.set("pax", String(pax));
  const qs = q.toString();
  return `/book${qs ? `?${qs}` : ""}`;
}

/**
 * Where the home booking bar sends the guest (W-5): `/r/<resort>?flight=…&date=…&pax=…`,
 * `/book?...` for other Koh Lipe stays, or `null` until a stay is picked.
 */
export function bookingBarHref(values: { resort: string; flight?: string; date?: string; pax?: number }): string | null {
  const slug = values.resort.trim();
  if (slug === DIRECT_RESORT_VALUE) return directBookingHref({ flight: values.flight, date: values.date, pax: values.pax });
  if (!PARTNER_RESORTS.some((r) => r.slug === slug)) return null;
  return resortBookingHref(slug, { flight: values.flight, date: values.date, pax: values.pax });
}
