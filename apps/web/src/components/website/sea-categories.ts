import { JOURNAL_CATEGORIES, type JournalCategory } from "@seatoo/domain/journal";
import type { LText } from "@seatoo/domain/types";

/**
 * V-11: the sea-category menu ("เกาะ & หาด", "ดำน้ำ", ...) — the journal categories from
 * @seatoo/domain, each opening the journal filtered to it.
 */

export const SEA_CATEGORIES = JOURNAL_CATEGORIES.filter((c): c is { id: JournalCategory; label: LText } => c.id !== "all");

export const seaCategoryHref = (id: JournalCategory) => `/journal?cat=${id}`;

/** `?cat=` from the journal URL, or "all" when it's missing or not a real category. */
export function parseSeaCategory(raw: string | string[] | undefined): "all" | JournalCategory {
  const v = Array.isArray(raw) ? raw[0] : raw;
  return SEA_CATEGORIES.find((c) => c.id === v)?.id ?? "all";
}
