import type { Lang } from "@seatoo/domain/types";

/**
 * W-5: the byline shown on guides. The domain's `author` ("SEATOO Editorial") is English, so the website shows
 * it in the page's language. Plain module so server and client components can both read it.
 */
export function authorName(lang: Lang): string {
  return lang === "en" ? "SEATOO team" : "ทีม SEATOO";
}

/** "5 min read" in the page's language. */
export function readTime(min: number, lang: Lang): string {
  return lang === "en" ? `${min} min read` : `อ่าน ${min} นาที`;
}
