/**
 * Resort partnership leads from /for-resorts (P-3).
 * Spam protection: honeypot field, length limits, simple per-IP rate limit.
 */
import type { PartnerLead } from "@seatoo/domain/types";
import { BookingError } from "./bookings";
import { code, kvUpdate, mutateDb, nowIso, readDb } from "./db";
import { pushLine } from "./messaging";

const WINDOW_MS = 60 * 60 * 1000;
const MAX_PER_WINDOW = 5;

/** Per-IP limit on lead submissions, shared by every server instance (P-17). */
export function rateLimited(ip: string, now = Date.now()): Promise<boolean> {
  return kvUpdate<number[], boolean>(`lead-ip:${ip}`, (cur) => {
    const recent = (cur ?? []).filter((t) => now - t < WINDOW_MS);
    recent.push(now);
    return { next: recent, ttlMs: WINDOW_MS, result: recent.length > MAX_PER_WINDOW };
  });
}

export interface LeadInput {
  resort?: string;
  contact?: string;
  role?: string;
  email?: string;
  phone?: string;
  rooms?: number | string;
  intent?: string;
  message?: string;
  /** Honeypot: real users never fill this hidden field. */
  website?: string;
}

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Returns null for a honeypot hit (pretend success, store nothing). */
export async function createPartnerLead(input: LeadInput): Promise<PartnerLead | null> {
  if (input.website) return null;
  const resort = clip(input.resort, 120);
  const contact = clip(input.contact, 120);
  const email = clip(input.email, 160);
  if (!resort || !contact) throw new BookingError("resort_and_contact_required");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new BookingError("invalid_email");
  const intent = input.intent === "call" || input.intent === "loi" ? input.intent : "info";
  const roomsNum = Number(input.rooms);
  const lead: PartnerLead = {
    id: code("PL-"),
    createdAt: nowIso(),
    resort,
    contact,
    role: clip(input.role, 80) || undefined,
    email,
    phone: clip(input.phone, 40) || undefined,
    rooms: Number.isFinite(roomsNum) && roomsNum > 0 && roomsNum < 10000 ? Math.floor(roomsNum) : undefined,
    intent,
    message: clip(input.message, 2000) || undefined,
    status: "new",
  };
  await mutateDb((db) => {
    db.partnerLeads.unshift(lead);
  });
  pushLine(
    process.env.OPS_LINE_TO,
    `[SEATOO Lead] ${lead.resort} (${lead.rooms ?? "?"} ห้อง) · ${lead.contact} · ${lead.email} · ${lead.intent.toUpperCase()}`,
  ).catch(() => {});
  return lead;
}

export async function listPartnerLeads() {
  return (await readDb()).partnerLeads;
}
