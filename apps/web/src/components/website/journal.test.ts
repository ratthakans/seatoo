import { describe, expect, it } from "vitest";
import { JOURNAL_ARTICLES, JOURNAL_CATEGORIES, findArticle } from "@seatoo/domain/journal";
import { CONCIERGE } from "@seatoo/domain/concierge";

const allText = (a: (typeof JOURNAL_ARTICLES)[number]) =>
  [a.title, a.excerpt, ...a.sections.flatMap((s) => [s.heading, s.body])].flatMap((l) => [l.th, l.en]).join("\n");

describe("journal content (V-3)", () => {
  it("has about ten articles with unique slugs and one featured story", () => {
    expect(JOURNAL_ARTICLES.length).toBeGreaterThanOrEqual(10);
    expect(new Set(JOURNAL_ARTICLES.map((a) => a.slug)).size).toBe(JOURNAL_ARTICLES.length);
    expect(JOURNAL_ARTICLES.filter((a) => a.featured)).toHaveLength(1);
  });

  it("covers every sea category with at least one article", () => {
    for (const c of JOURNAL_CATEGORIES) {
      if (c.id === "all") continue;
      expect(JOURNAL_ARTICLES.some((a) => a.category === c.id)).toBe(true);
    }
  });

  it("is complete in Thai and English", () => {
    for (const a of JOURNAL_ARTICLES) {
      expect(a.sections.length).toBeGreaterThan(0);
      for (const l of [a.title, a.excerpt, ...a.sections.flatMap((s) => [s.heading, s.body])]) {
        expect(l.th.trim()).not.toBe("");
        expect(l.en.trim()).not.toBe("");
        expect(l.th).toMatch(/[฀-๿]/);
      }
    }
  });

  it("never mentions products we cut", () => {
    const banned =
      /hong ?move|hongmove|captain mad|ครูนีน่า|นีน่า|kru nina|บังหมัด|split.?bill|หารค่าเรือ|เช่าอุปกรณ์|gear rental|discount code|โค้ดส่วนลด|catamaran|คาตามารัน/i;
    for (const a of JOURNAL_ARTICLES) expect(allText(a)).not.toMatch(banned);
  });

  it("quotes our price from CONCIERGE only", () => {
    const guide = findArticle("hat-yai-flight-to-pak-bara-speedboat-guide");
    expect(guide).toBeDefined();
    expect(allText(guide!)).toContain(CONCIERGE.pricePerPerson.toLocaleString("en-US"));
  });

  it("keeps the slugs that still fit the new direction", () => {
    for (const slug of [
      "hat-yai-flight-to-pak-bara-speedboat-guide",
      "sunrise-vs-pattaya-vs-sunset-beach-koh-lipe",
      "inner-vs-outer-reef-snorkeling-koh-lipe",
      "first-time-freediving-koh-adang-guide",
      "andaman-season-calendar-when-to-visit-lipe",
      "pack-carry-on-only-for-island-trips",
    ])
      expect(findArticle(slug)).toBeDefined();
  });
});
