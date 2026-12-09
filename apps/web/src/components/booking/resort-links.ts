/**
 * Booking links and `?flight=&date=&pax=` prefill for `/book` (W-4, W-6).
 * R-10: no resort is a signed SEATOO partner yet, so nothing here names a resort or links to `/r/<resort>`
 * (that route now redirects to `/book`). No eligibility here: `/book` checks the flight with the API.
 */
import { CONCIERGE } from "@seatoo/domain/concierge";
import { DEFAULT_ROUTE, routeById, type IslandRoute } from "@seatoo/domain/routes";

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

/** Where the home booking bar sends the guest (W-5): always `/book?flight=…&date=…&pax=…` (R-10). */
export function bookingBarHref(values: { flight?: string; date?: string; pax?: number }): string {
  return directBookingHref({ flight: values.flight, date: values.date, pax: values.pax });
}

/**
 * W-4: `/book?island=` (from the home hero). Only a `live` route can be booked — Koh Lipe today; the route data in
 * `@seatoo/domain/routes` decides. Missing → the default (Koh Lipe), so plain `/book` keeps working.
 * - `live`: show the booking form for this island
 * - `not_live`: a known island that isn't open yet → a short note linking to `/islands/<id>`
 * - `unknown`: not one of our islands → a short note linking to `/islands`
 */
export type BookIsland = { kind: "live"; route: IslandRoute } | { kind: "not_live"; route: IslandRoute } | { kind: "unknown" };

export function parseBookIsland(raw: Param): BookIsland {
  const id = first(raw).trim().toLowerCase();
  const route = routeById(id || DEFAULT_ROUTE);
  if (!route) return { kind: "unknown" };
  return route.status === "live" ? { kind: "live", route } : { kind: "not_live", route };
}

/** Where the "not open yet" note on `/book` points. */
export function islandInfoHref(island: BookIsland): string {
  return island.kind === "unknown" ? "/islands" : `/islands/${island.route.id}`;
}
