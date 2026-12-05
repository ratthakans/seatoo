/**
 * "What to do on the island" (V-4 / V-5 / V-6, plan v8 §3).
 *
 * Phase 2 of the plan is recommend + hand off: SEATOO shows a short, curated list per topic and the
 * guest books directly with the partner (WhatsApp). No partner is listed until the owner has visited
 * and agreed terms with them (V-1) — until then each section only links to our journal guides.
 * Safe to import from client components (no costs or commissions here).
 */
import type { LText } from "./types";
import { JOURNAL_ARTICLES, type JournalCategory } from "./journal";
import { DEFAULT_ROUTE } from "./routes";

export type GuideKind = "islands" | "diving" | "water" | "food";

export interface PartnerListing {
  id: string;
  kind: GuideKind;
  name: string;
  summary: LText;
  /** Where on Koh Lipe, e.g. "Sunrise Beach". */
  area: LText;
  /** Indicative starting price in THB, only once agreed with the partner. */
  priceFrom?: number;
  /** E.164 number the guest messages to book (wa.me link). */
  whatsapp?: string;
  image?: string;
}

/** Curated partners ("SEATOO Picked"). Empty until V-1 signs real partners — never add placeholders. */
export const ISLAND_PARTNERS: PartnerListing[] = [];

export const GUIDE_SECTIONS: { kind: GuideKind; title: LText; journalCategory: JournalCategory }[] = [
  { kind: "islands", title: { th: "เกาะ & หาด", en: "Islands & beaches" }, journalCategory: "islands" },
  { kind: "diving", title: { th: "ดำน้ำ", en: "Snorkelling & diving" }, journalCategory: "diving" },
  { kind: "water", title: { th: "คายัค SUP หางยาว", en: "Kayak, SUP & longtail" }, journalCategory: "water" },
  { kind: "food", title: { th: "กินอะไรดี", en: "Where to eat" }, journalCategory: "food" },
];

export interface GuideSection {
  kind: GuideKind;
  title: LText;
  articles: { slug: string; title: LText; image: string }[];
  partners: PartnerListing[];
}

/**
 * Sections for one island. Our journal guides and partners are Koh Lipe only for now, so any other
 * route gets no sections (I-1) — never show Lipe content for another island.
 */
export function islandGuide(partners: PartnerListing[] = ISLAND_PARTNERS, route: string = DEFAULT_ROUTE): GuideSection[] {
  if (route !== DEFAULT_ROUTE) return [];
  return GUIDE_SECTIONS.map((s) => ({
    kind: s.kind,
    title: s.title,
    articles: JOURNAL_ARTICLES.filter((a) => a.category === s.journalCategory).map((a) => ({
      slug: a.slug,
      title: a.title,
      image: a.image,
    })),
    partners: partners.filter((p) => p.kind === s.kind),
  }));
}
