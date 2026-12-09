/**
 * R-18: who may see / change a concierge booking.
 *
 * The booking code is printed on the QR that drivers and Hosts scan, so it is NOT a secret.
 * Full guest data and guest actions (return boat, "can't find driver") need one of:
 * - the signed-in owner (same user id, or same phone as the booking contact),
 * - the booking's guest key: an HMAC of the code, sent only in the guest's own links
 *   (WhatsApp / email / the POST /bookings response), never shown on the QR,
 * - the contact phone typed by the guest (not echoed by any public endpoint any more).
 * Anyone else gets a masked view.
 */
import { createHmac, timingSafeEqual } from "crypto";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { samePhone } from "@seatoo/domain/phone";
import { kvUpdate } from "./db";

/**
 * A2: a dedicated secret on every Vercel environment (production AND preview — a preview may point
 * at real data). No fallback to other secrets, so rotating CRON_SECRET never breaks guests' links.
 * Local dev / tests use a fixed value.
 */
export function guestSecret() {
  const s = process.env.SEATOO_GUEST_KEY_SECRET;
  if (s) return s;
  if (process.env.VERCEL_ENV) throw new Error("guest_key_secret_missing");
  return "seatoo-local-guest-secret";
}

/** 22-char key for one booking code. Stable, so old links keep working. */
export function guestKey(bookingCode: string) {
  return createHmac("sha256", guestSecret()).update(`guest:${bookingCode.toUpperCase()}`).digest("base64url").slice(0, 22);
}

export function validGuestKey(bookingCode: string, key: unknown) {
  if (typeof key !== "string" || key.length !== 22) return false;
  const a = Buffer.from(key);
  const b = Buffer.from(guestKey(bookingCode));
  return a.length === b.length && timingSafeEqual(a, b);
}

/** The guest's own link to their ticket page. */
export function guestBookingLink(appUrl: string, bookingCode: string) {
  return `${appUrl.replace(/\/$/, "")}/booking/${encodeURIComponent(bookingCode)}?k=${guestKey(bookingCode)}`;
}

export interface GuestProof {
  userId?: string;
  userPhone?: string;
  key?: string;
  phone?: string;
}

/** True when the caller may see full data and act for the guest. */
export function ownsBooking(b: ConciergeBooking, proof: GuestProof) {
  if (proof.userId && b.userId === proof.userId) return true;
  if (proof.userPhone && samePhone(proof.userPhone, b.contact.phone)) return true;
  if (validGuestKey(b.code, proof.key)) return true;
  return !!proof.phone && phoneProofMatches(proof.phone, b.contact.phone);
}

/**
 * A2: the phone a guest types as proof. Same rules as login, plus: foreign numbers typed in local
 * form ("07700 900123" for "+44 7700 900123") match on the last 9 digits.
 */
export function phoneProofMatches(typed: string, contact: string) {
  if (samePhone(typed, contact)) return true;
  const a = typed.replace(/\D/g, "");
  const b = contact.replace(/\D/g, "");
  return a.length >= 9 && b.length >= 9 && a.slice(-9) === b.slice(-9);
}

const MISS_WINDOW_MS = 60 * 60 * 1000;
const MAX_MISSES = 30;
// A2: only unknown codes count here, and a caller with proof (key / signed-in owner) is never blocked.

/** Per-IP budget of failed code look-ups / failed proofs (brute-force guard). True = blocked. */
export function lookupBlocked(ip: string, now = Date.now()): Promise<boolean> {
  return kvUpdate<number[], boolean>(`booking-miss:${ip}`, (cur) => {
    const recent = (cur ?? []).filter((t) => now - t < MISS_WINDOW_MS);
    return { next: recent, ttlMs: MISS_WINDOW_MS, result: recent.length >= MAX_MISSES };
  });
}

export function recordLookupMiss(ip: string, now = Date.now()): Promise<void> {
  return kvUpdate<number[], void>(`booking-miss:${ip}`, (cur) => {
    const recent = (cur ?? []).filter((t) => now - t < MISS_WINDOW_MS);
    recent.push(now);
    return { next: recent, ttlMs: MISS_WINDOW_MS, result: undefined };
  });
}

const PHONE_MISS_MAX = 5;

/** A2: wrong phones typed for ONE booking (per code, not per IP — shared wifi never locks others out). */
export function phoneProofBlocked(code: string, now = Date.now()): Promise<boolean> {
  return kvUpdate<number[], boolean>(`phone-miss:${code.toUpperCase()}`, (cur) => {
    const recent = (cur ?? []).filter((t) => now - t < MISS_WINDOW_MS);
    return { next: recent, ttlMs: MISS_WINDOW_MS, result: recent.length >= PHONE_MISS_MAX };
  });
}

export function recordPhoneMiss(code: string, now = Date.now()): Promise<void> {
  return kvUpdate<number[], void>(`phone-miss:${code.toUpperCase()}`, (cur) => {
    const recent = (cur ?? []).filter((t) => now - t < MISS_WINDOW_MS);
    recent.push(now);
    return { next: recent, ttlMs: MISS_WINDOW_MS, result: undefined };
  });
}

/** "+66 81 234 5678" → "•••• 78" (A2: 2 digits, so the mask doesn't help guess the proof) */
export function maskPhone(p?: string) {
  if (!p) return p;
  const d = p.replace(/\D/g, "");
  return d.length <= 4 ? "••••" : `•••• ${d.slice(-2)}`;
}

/** "nattapol@example.com" → "n•••@example.com" */
export function maskEmail(e?: string) {
  if (!e) return e;
  const [u, d] = e.split("@");
  return d ? `${u.slice(0, 1)}•••@${d}` : "•••";
}

/** "Nattapol Thalengam" → "Nattapol T." */
export function shortName(n: string) {
  const parts = n.trim().split(/\s+/);
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1].slice(0, 1)}.` : (parts[0] ?? "");
}
