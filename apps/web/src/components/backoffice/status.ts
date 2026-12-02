import { errorText, label, strings, type Lang } from "@seatoo/design-tokens";
import type { GuaranteeStatus } from "@seatoo/domain/guarantee";
import type { CheckInPoint } from "@seatoo/domain/concierge";

/**
 * B-1 · Words and colours the Backoffice shows for statuses, roles and API errors.
 * Everything comes from `@seatoo/design-tokens`; `LOCAL_ERRORS` only covers error codes the
 * tokens don't have yet (reported to the PM — delete each entry once its `error.*` key exists).
 */

export type BookingStatus = "pending_payment" | "confirmed" | "completed" | "cancelled";
export type StaffRole = "pier" | "driver" | "resort" | "traveler" | "admin";
export type LeadStatus = "new" | "contacted" | "closed" | "approved" | "rejected";

export const guaranteeLabel = (s: GuaranteeStatus, lang: Lang) => label(`guarantee.${s}`, lang);
export const bookingLabel = (s: BookingStatus, lang: Lang) => label(`booking.${s}`, lang);
export const checkInLabel = (p: CheckInPoint, lang: Lang) => label(`checkin.${p}`, lang);
/** Legacy roles (captain, shop, brand) have no token → shown as-is. */
export const roleLabel = (r: string, lang: Lang) => (`role.${r}` in strings ? label(`role.${r}`, lang) : r);
export const leadLabel = (s: LeadStatus, lang: Lang) => label(`lead.${s}`, lang);

/** API error codes the Backoffice can receive that have no `error.*` token yet. [th, en] */
export const LOCAL_ERRORS: Record<string, [string, string]> = {
  new_boat_required: ["ต้องระบุรอบเรือใหม่และวันที่", "New boat and date are required."],
  overnight_details_required: ["ต้องระบุชื่อที่พัก จำนวนห้อง และราคา", "Partner name, rooms and cost are required."],
  case_not_found: ["ไม่พบเคสนี้", "Case not found."],
  phone_required: ["ใบสมัครนี้ไม่มีเบอร์โทร — กรอกเบอร์สำหรับเข้าระบบ", "This application has no phone — enter one for the login."],
  invalid_role: ["บทบาทไม่ถูกต้อง", "Pick a valid role."],
  invalid_status: ["สถานะไม่ถูกต้อง", "Pick a valid status."],
  invalid_json: ["ข้อมูลที่ส่งไม่ถูกต้อง", "The request was not valid."],
};

/** Codes the client produces itself, mapped onto token codes. */
const CLIENT_CODES: Record<string, string> = { offline: "network" };

/** User-facing text for an API error code: tokens first, local fallback for codes the tokens lack. */
export function apiErrorText(code: string | undefined | null, lang: Lang): string {
  const c = code ? (CLIENT_CODES[code] ?? code) : undefined;
  if (c && `error.${c}` in strings) return errorText(c, lang);
  const local = c ? LOCAL_ERRORS[c] : undefined;
  if (local) return lang === "th" ? local[0] : local[1];
  return errorText(c, lang);
}
