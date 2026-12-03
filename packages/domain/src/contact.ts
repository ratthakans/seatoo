/** Public support contact and licence. Safe for client components (S-8). */
export const SUPPORT_PHONE = "02-114-7788";
export const SUPPORT_WHATSAPP = "https://wa.me/6621147788";
/** Real TAT licence number only. Empty until the licence is issued — never add a fallback. */
export const TAT_LICENSE = process.env.NEXT_PUBLIC_TAT_LICENSE?.trim() || "";
