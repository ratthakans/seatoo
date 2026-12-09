import { colors } from "@seatoo/design-tokens";

type T = (th: string, en: string) => string;

/** Rating fields as the server returns them: present only with ≥5 verified reviews (`withVerifiedRatings`). */
export interface VerifiedRating {
  rating?: number;
  reviews?: number;
}

/** "★ 4.8 (12 verified)" when the server sent a verified rating, otherwise a plain "no verified reviews yet". */
export function ratingLabel(item: VerifiedRating, t: T): string {
  if (typeof item.rating !== "number" || typeof item.reviews !== "number") {
    return t("ยังไม่มีรีวิวจริง", "No verified reviews yet");
  }
  return `★ ${item.rating.toFixed(1)} (${item.reviews} ${t("รีวิวยืนยันแล้ว", "verified")})`;
}

/** Sale status for ops: on sale only when the domain marks it `bookable` (signed partner, `BOOKABLE_SLUGS`). */
export function saleStatus(item: { bookable: boolean }, t: T): { status: "on_sale" | "enquire_only"; text: string; color: string } {
  return item.bookable
    ? { status: "on_sale", text: t("เปิดขาย", "On sale"), color: colors.ok }
    : { status: "enquire_only", text: t("สอบถามเท่านั้น (ยังไม่มีสัญญา)", "Enquire only (no signed partner)"), color: colors.muted };
}

/** Merge server-verified ratings (by slug) onto the domain list, which carries none. */
export function mergeRatings<I extends { slug: string }>(
  items: I[],
  verified: (VerifiedRating & { slug: string })[],
): (I & VerifiedRating)[] {
  const bySlug = new Map(verified.map((v) => [v.slug, v]));
  return items.map((item) => {
    const v = bySlug.get(item.slug);
    return v && typeof v.rating === "number" && typeof v.reviews === "number" ? { ...item, rating: v.rating, reviews: v.reviews } : item;
  });
}
