import type { LeadStatus, StaffRole } from "@/components/backoffice/status";

/**
 * B-1 · Pure helpers for the ops "Partner applications" and "Staff & partner accounts" panels.
 * The server (`@seatoo/server/accounts`) enforces the same rules; these only give instant feedback.
 */

/** Roles ops may grant via POST /api/v1/ops/staff. `traveler` removes partner access. */
export const ASSIGNABLE_ROLES = ["pier", "driver", "resort", "traveler"] as const satisfies readonly StaffRole[];
export type AssignableRole = (typeof ASSIGNABLE_ROLES)[number];

/** Same rule as the server: lowercase letters, digits and dashes, no dash at either end, ≤ 60 chars. */
const RESORT_SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,58}[a-z0-9])?$/;

export function isValidResortSlug(slug: string): boolean {
  return RESORT_SLUG_RE.test(slug);
}

/** A starting slug from a resort name ("Sita Beach Resort" → "sita-beach-resort"). Thai-only names give "". */
export function suggestResortSlug(name: string): string {
  return name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
}

export function normalizePhone(phone: string): string {
  return phone.replace(/\D/g, "");
}

export function isValidPhone(phone: string): boolean {
  const d = normalizePhone(phone);
  return d.length >= 9 && d.length <= 15;
}

/** Client-side check of a staff form. Returns the API error code it would get, or null. */
export function staffInputError(input: { phone: string; role: string; resortSlug?: string }): string | null {
  if (!isValidPhone(input.phone)) return "invalid_phone";
  if (!(ASSIGNABLE_ROLES as readonly string[]).includes(input.role)) return "invalid_role";
  if (input.role === "resort" && !isValidResortSlug((input.resortSlug ?? "").trim())) return "invalid_resort_slug";
  return null;
}

/** Client-side check of the "Approve" form. Phone may be empty when the lead already has one. */
export function approveInputError(input: { resortSlug: string; phone: string }, leadPhone?: string): string | null {
  if (!isValidResortSlug(input.resortSlug.trim())) return "invalid_resort_slug";
  const phone = input.phone.trim() || leadPhone || "";
  if (!phone) return "phone_required";
  if (!isValidPhone(phone)) return "invalid_phone";
  return null;
}

/** Which status buttons ops sees on an application. Approve is handled separately (needs a slug). */
export function leadNextStatuses(status: LeadStatus): LeadStatus[] {
  switch (status) {
    case "new":
      return ["contacted", "approved", "rejected"];
    case "contacted":
      return ["approved", "rejected", "closed"];
    case "rejected":
    case "closed":
      return ["contacted"];
    case "approved":
      return [];
  }
}

/** Open applications first (new, contacted), then the rest; newest first inside each group. */
export function sortLeads<L extends { status: LeadStatus; createdAt: string }>(leads: L[]): L[] {
  const open = (s: LeadStatus) => (s === "new" ? 0 : s === "contacted" ? 1 : 2);
  return [...leads].sort((a, b) => open(a.status) - open(b.status) || b.createdAt.localeCompare(a.createdAt));
}
