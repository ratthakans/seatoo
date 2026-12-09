/** Public support contact and licence. Safe for client components (S-8). */
/** Phone + WhatsApp 092-390-5464 (owner confirmed 2026-12-09). */
export const SUPPORT_PHONE = "092-390-5464";
export const SUPPORT_WHATSAPP = "https://wa.me/66923905464";
/** Real TAT licence number only. Empty until the licence is issued — never add a fallback. */
export const TAT_LICENSE = process.env.NEXT_PUBLIC_TAT_LICENSE?.trim() || "";
