import { errorText, label, strings, type Lang } from "@seatoo/design-tokens";
import type { GuaranteeCase, GuaranteeStatus } from "@seatoo/domain/guarantee";
import type { CheckInPoint } from "@seatoo/domain/concierge";

/**
 * B-1 · Words and colours the Backoffice shows for statuses, roles and API errors.
 * Everything comes from `@seatoo/design-tokens` — never type these words or colours again here.
 */

export type BookingStatus = "pending_payment" | "confirmed" | "completed" | "cancelled";
export type StaffRole = "pier" | "driver" | "resort" | "traveler" | "admin";
export type LeadStatus = "new" | "contacted" | "closed" | "approved" | "rejected";
export type GuaranteeCause = GuaranteeCase["cause"];

export const guaranteeLabel = (s: GuaranteeStatus, lang: Lang) => label(`guarantee.${s}`, lang);
export const bookingLabel = (s: BookingStatus, lang: Lang) => label(`booking.${s}`, lang);
export const checkInLabel = (p: CheckInPoint, lang: Lang) => label(`checkin.${p}`, lang);
/** A role with no token (e.g. an old one left in a database) is shown as-is. */
export const roleLabel = (r: string, lang: Lang) => (`role.${r}` in strings ? label(`role.${r}`, lang) : r);
export const leadLabel = (s: LeadStatus, lang: Lang) => label(`lead.${s}`, lang);

/** Button verb for moving a guarantee case to `s` ("Rebook to next boat"). */
export const caseActionLabel = (s: GuaranteeStatus, lang: Lang) => label(`case.to.${s}`, lang);
export const causeLabel = (cause: GuaranteeCause, lang: Lang) => label(`cause.${cause}`, lang);

/** Codes the client produces itself, mapped onto token codes. */
const CLIENT_CODES: Record<string, string> = { offline: "network" };

/** User-facing text for an API error code (unknown codes → `error.unknown`). */
export function apiErrorText(code: string | undefined | null, lang: Lang): string {
  return errorText(code ? (CLIENT_CODES[code] ?? code) : undefined, lang);
}
