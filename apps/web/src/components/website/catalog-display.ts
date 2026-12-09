/**
 * GL-1 / GL-2 display rules for catalog items on the website. Pure helpers (tested in catalog-display.test.ts).
 * - A star rating is shown ONLY when the server attached one from SEATOO verified reviews (≥ MIN_REVIEWS_FOR_RATING).
 * - Items that are not `bookable` are enquire-only: a WhatsApp link to SUPPORT_WHATSAPP, never a cart or pay button.
 */
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { MIN_REVIEWS_FOR_RATING, type CatalogItem } from "@seatoo/domain/marketplace";

export interface VerifiedRating {
  value: number;
  reviews: number;
}

/** The rating to show, or `null` — no placeholder, no default, no "new" badge. */
export function verifiedRating(item: Pick<CatalogItem, "rating" | "reviews">): VerifiedRating | null {
  const { rating, reviews } = item;
  if (typeof rating !== "number" || typeof reviews !== "number") return null;
  if (!Number.isFinite(rating) || rating <= 0 || reviews < MIN_REVIEWS_FOR_RATING) return null;
  return { value: rating, reviews };
}

/** Guests can add this to the cart / pay for it. Reads the flag the domain/API set — never decides on its own. */
export function canBook(item: Pick<CatalogItem, "bookable">): boolean {
  return item.bookable === true;
}

/** `wa.me` link to SEATOO support with the item title pre-filled. */
export function whatsappEnquiryUrl(title: string, lang: "th" | "en"): string {
  const text = lang === "th" ? `สวัสดีครับ/ค่ะ สนใจสอบถาม: ${title}` : `Hi SEATOO, I'd like to ask about: ${title}`;
  const sep = SUPPORT_WHATSAPP.includes("?") ? "&" : "?";
  return `${SUPPORT_WHATSAPP}${sep}text=${encodeURIComponent(text)}`;
}
