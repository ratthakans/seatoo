import { describe, expect, it } from "vitest";
import { JOURNAL_ARTICLES } from "@seatoo/domain/journal";
import { SEA_CATEGORIES, parseSeaCategory, seaCategoryHref } from "./sea-categories";

describe("sea categories (V-11)", () => {
  it("are the six journal categories, TH + EN, without 'all'", () => {
    expect(SEA_CATEGORIES.map((c) => c.id)).toEqual(["islands", "diving", "water", "food", "getting-there", "planning"]);
    for (const c of SEA_CATEGORIES) {
      expect(c.label.th).toBeTruthy();
      expect(c.label.en).toBeTruthy();
    }
  });

  it("each has at least one article to land on", () => {
    for (const c of SEA_CATEGORIES)
      expect(
        JOURNAL_ARTICLES.some((a) => a.category === c.id),
        c.id,
      ).toBe(true);
  });

  it("link to the filtered journal and parse back", () => {
    for (const c of SEA_CATEGORIES) {
      const href = seaCategoryHref(c.id);
      expect(href).toBe(`/journal?cat=${c.id}`);
      expect(parseSeaCategory(new URL(href, "https://x.test").searchParams.get("cat") ?? undefined)).toBe(c.id);
    }
  });

  it("falls back to 'all' for anything else", () => {
    expect(parseSeaCategory(undefined)).toBe("all");
    expect(parseSeaCategory("all")).toBe("all");
    expect(parseSeaCategory("flights")).toBe("all");
    expect(parseSeaCategory(["diving", "food"])).toBe("diving");
  });
});
