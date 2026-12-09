/** Public support contact and licence. Safe for client components (S-8). */
/** Phone + WhatsApp 092-390-5464 (owner confirmed 2026-12-09). */
export const SUPPORT_PHONE = "092-390-5464";
export const SUPPORT_WHATSAPP = "https://wa.me/66923905464";
/** Real TAT licence number only. Empty until the licence is issued — never add a fallback. */
export const TAT_LICENSE = process.env.NEXT_PUBLIC_TAT_LICENSE?.trim() || "";

/** Team starts a refund within this many business days of the cancellation (owner decision 2026-12-09). */
export const REFUND_START_BUSINESS_DAYS = 2;

/** Support hours shown on legal pages and tickets (owner decision 2026-12-09: first van → last boat). */
export const SUPPORT_HOURS = { th: "ทุกวัน 06:30–21:00 น.", en: "daily 06:30–21:00 (Bangkok time)" } as const;

/**
 * Registered company details for /terms and /privacy. Real values only, set in Vercel env —
 * every line is hidden while its value is empty (never a placeholder or a guess).
 */
export const COMPANY = {
  nameTh: process.env.NEXT_PUBLIC_COMPANY_NAME_TH?.trim() || "",
  nameEn: process.env.NEXT_PUBLIC_COMPANY_NAME_EN?.trim() || "",
  regNo: process.env.NEXT_PUBLIC_COMPANY_REG_NO?.trim() || "",
  address: process.env.NEXT_PUBLIC_COMPANY_ADDRESS?.trim() || "",
  /** Inbox someone actually reads; empty → WhatsApp/phone only. */
  email: process.env.NEXT_PUBLIC_SUPPORT_EMAIL?.trim() || "",
} as const;
