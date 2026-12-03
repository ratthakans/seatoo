/**
 * Accounts and roles (S-3). One login system for all 4 products:
 * - guests sign up implicitly with phone + OTP (`upsertTraveler`);
 * - resorts apply via a partner lead, ops approves it here;
 * - Hosts (pier) and drivers are created by ops here;
 * - admin is never granted through the API (seed / env only).
 */
import type { Database, PartnerLead, User, UserRole } from "@seatoo/domain/types";
import { canonicalPhone, samePhone } from "@seatoo/domain/phone";
import { BookingError } from "./bookings";
import { code, mutateDb, nowIso, readDb } from "./db";

/** Roles ops may grant. `traveler` removes partner access. */
export const ASSIGNABLE_ROLES = ["pier", "driver", "resort", "traveler"] as const;
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;
const LEAD_STATUSES: PartnerLead["status"][] = ["new", "contacted", "closed", "approved", "rejected"];

export interface StaffInput {
  phone?: string;
  name?: string;
  role?: string;
  resortSlug?: string;
}

const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Create the user if needed and set their role. Returns the saved user. */
export function setUserRole(input: StaffInput): Promise<User> {
  return mutateDb((db) => setUserRoleIn(db, input));
}

function setUserRoleIn(db: Database, input: StaffInput): User {
  const phone = String(input.phone ?? "").replace(/\D/g, ""); // stored as typed; matched with samePhone()
  if (canonicalPhone(phone).length < 9 || phone.length > 15) throw new BookingError("invalid_phone");
  const role = input.role as AssignableRole;
  if (!ASSIGNABLE_ROLES.includes(role)) throw new BookingError("invalid_role");
  const resortSlug = clip(input.resortSlug, 60).toLowerCase();
  if (role === "resort" && !SLUG_RE.test(resortSlug)) throw new BookingError("invalid_resort_slug");
  const name = clip(input.name, 120);

  let user = db.users.find((u) => samePhone(u.phone, phone));
  if (user?.role === "admin") throw new BookingError("cannot_change_admin", 409);
  if (!user) {
    user = { id: code("u-", 8), phone, name: name || "Partner", role: role as UserRole, points: 0, createdAt: nowIso() };
    db.users.push(user);
  }
  user.role = role as UserRole;
  if (name) user.name = name;
  if (role === "resort") user.resortSlug = resortSlug;
  else delete user.resortSlug;
  return user;
}

/** Everyone with partner or staff access (not plain guests). */
export async function listStaff(): Promise<User[]> {
  return (await readDb()).users
    .filter((u) => u.role !== "traveler")
    .sort((a, b) => a.role.localeCompare(b.role) || a.name.localeCompare(b.name));
}

export interface LeadUpdate {
  status?: string;
  /** Required when approving: the resort's slug for /r/[resort] and Arrival Sync. */
  resortSlug?: string;
  /** Optional when approving: overrides the lead's phone for the login account. */
  phone?: string;
}

/** Move a lead along. Approving creates (or upgrades) the resort's login account. */
export function updatePartnerLead(id: string, update: LeadUpdate): Promise<PartnerLead> {
  const status = update.status as PartnerLead["status"];
  if (!LEAD_STATUSES.includes(status)) return Promise.reject(new BookingError("invalid_status"));
  return mutateDb((db) => {
    const lead = db.partnerLeads.find((l) => l.id === id);
    if (!lead) throw new BookingError("not_found", 404);
    if (status === "approved") {
      const phone = update.phone || lead.phone;
      if (!phone) throw new BookingError("phone_required");
      const user = setUserRoleIn(db, { phone, name: lead.contact, role: "resort", resortSlug: update.resortSlug });
      lead.userId = user.id;
      if (user.resortSlug) lead.resortSlug = user.resortSlug;
    }
    lead.status = status;
    lead.updatedAt = nowIso();
    return lead;
  });
}
