/**
 * Island waitlist (I-2, plan v9 §2): "tell me when this island opens". Only for islands that are not
 * open for sale yet. Doubles as demand data for choosing the launch order, and as a direct-booking list.
 * Spam protection: honeypot, length limits, per-IP rate limit. One entry per island + phone/email.
 */
import { ROUTES, routeById } from "@seatoo/domain/routes";
import type { WaitlistEntry } from "@seatoo/domain/types";
import { BookingError } from "./bookings";
import { code, kvUpdate, mutateDb, nowIso, readDb } from "./db";
import { pushLine } from "./messaging";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 10;

export function waitlistRateLimited(ip: string, now = Date.now()): Promise<boolean> {
  return kvUpdate<number[], boolean>(`waitlist-ip:${ip}`, (cur) => {
    const recent = (cur ?? []).filter((t) => now - t < WINDOW_MS);
    recent.push(now);
    return { next: recent, ttlMs: WINDOW_MS, result: recent.length > MAX_PER_WINDOW };
  });
}

export interface WaitlistInput {
  route?: string;
  /** Optional preferred island zone/beach id (e.g. "kai-bae", "white-sand"). */
  zone?: string;
  name?: string;
  phone?: string;
  email?: string;
  lang?: string;
  consent?: boolean;
  source?: string;
  /** Honeypot: real users never fill this hidden field. */
  website?: string;
}

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Errors: unknown_route 400, route_is_live 409 (book it instead), waitlist_closed 409 (information-only
 * island, not on the launch plan), consent_required 400,
 * contact_required 400 (a phone with 9+ digits or a valid email). Returns null for a honeypot hit.
 * Signing up twice for the same island returns the existing entry.
 */
export async function joinWaitlist(input: WaitlistInput): Promise<WaitlistEntry | null> {
  if (input.website) return null;
  const route = routeById(clip(input.route, 20));
  if (!route) throw new BookingError("unknown_route");
  if (route.status === "live") throw new BookingError("route_is_live", 409);
  if (route.status !== "soon") throw new BookingError("waitlist_closed", 409);
  if (input.consent !== true) throw new BookingError("consent_required");
  const phoneDigits = clip(input.phone, 40).replace(/\D/g, "");
  const phone = phoneDigits.length >= 9 && phoneDigits.length <= 15 ? phoneDigits : undefined;
  const emailRaw = clip(input.email, 160).toLowerCase();
  const email = EMAIL_RE.test(emailRaw) ? emailRaw : undefined;
  if (!phone && !email) throw new BookingError("contact_required");
  const rawZone = clip(input.zone, 40);
  const matchedZone = rawZone ? route.zones.find((z) => z.id === rawZone) : undefined;

  const entry: WaitlistEntry = {
    id: code("WL-"),
    createdAt: nowIso(),
    route: route.id,
    zone: matchedZone?.id,
    name: clip(input.name, 80) || undefined,
    phone,
    email,
    lang: input.lang === "en" ? "en" : "th",
    consentAt: nowIso(),
    source: clip(input.source, 60) || undefined,
  };
  const saved = await mutateDb((db) => {
    const same = db.waitlist.find((w) => w.route === entry.route && ((phone && w.phone === phone) || (email && w.email === email)));
    if (same) {
      if (matchedZone && !same.zone) same.zone = matchedZone.id;
      return { entry: same, isNew: false };
    }
    db.waitlist.unshift(entry);
    return { entry, isNew: true };
  });
  if (saved.isNew) {
    const zoneTag = matchedZone ? ` (${matchedZone.name.th})` : "";
    pushLine(
      process.env.OPS_LINE_TO,
      `[SEATOO Waitlist] ${route.island.th}${zoneTag} · ${entry.name ?? "-"} · ${entry.phone ?? entry.email}`,
    ).catch(() => {});
  }
  return saved.entry;
}

/** Admin: every entry (newest first) + count per island, in route order. */
export async function waitlistReport() {
  const entries = (await readDb()).waitlist;
  const counts = Object.fromEntries(ROUTES.filter((r) => r.status === "soon").map((r) => [r.id, 0])) as Record<string, number>;
  for (const e of entries) counts[e.route] = (counts[e.route] ?? 0) + 1;
  return { entries, counts };
}
