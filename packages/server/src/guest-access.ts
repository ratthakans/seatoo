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

function guestSecret() {
  const s = process.env.SEATOO_GUEST_KEY_SECRET || process.env.SEATOO_DRIVER_TOKEN_SECRET || process.env.CRON_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production" && process.env.VERCEL_ENV === "production") throw new Error("guest_key_secret_missing");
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
  return !!proof.phone && samePhone(proof.phone, b.contact.phone);
}

const MISS_WINDOW_MS = 60 * 60 * 1000;
const MAX_MISSES = 30;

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

/** "+66 81 234 5678" → "•••• 5678" */
export function maskPhone(p?: string) {
  if (!p) return p;
  const d = p.replace(/\D/g, "");
  return d.length <= 4 ? "••••" : `•••• ${d.slice(-4)}`;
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
