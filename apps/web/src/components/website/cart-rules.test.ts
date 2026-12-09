import { describe, expect, it } from "vitest";
import { MARKETPLACE_CATALOG } from "@seatoo/domain/marketplace";
import { hasBookablePartnerItems, rejectedSlugs, showBundleUpsell, staleCartItems, upsellIfBookable } from "./cart-rules";

describe("staleCartItems (GL-2)", () => {
  it("flags saved lines that can't be paid for, and unknown slugs", () => {
    const stale = staleCartItems([
      { id: "a", itemSlug: "hdy-lipe-roundtrip", optionId: "x", date: "2030-01-15", pax: 2 },
      { id: "b", itemSlug: "lipe-4-island-inner-snorkel", optionId: "x", date: "2030-01-16", pax: 2 },
      { id: "c", itemSlug: "no-such-item", optionId: "x", date: "2030-01-16", pax: 2 },
    ]);
    expect(stale.map((s) => s.input.id)).toEqual(["b", "c"]);
    expect(stale[1].item).toBeUndefined();
  });

  it("an all-bookable cart has nothing stale", () => {
    expect(staleCartItems([{ id: "a", itemSlug: "hdy-lipe-roundtrip", optionId: "x", date: "2030-01-15", pax: 2 }])).toEqual([]);
  });
});

describe("409 item_not_bookable (GL-2)", () => {
  it("flags exactly the lines the server named, even if the local catalog says bookable", () => {
    const items = [
      { id: "a", itemSlug: "hdy-lipe-roundtrip", optionId: "x", date: "2030-01-15", pax: 2 },
      { id: "b", itemSlug: "hdy-lipe-roundtrip", optionId: "x", date: "2030-01-20", pax: 2 },
    ];
    const rejected = rejectedSlugs({ error: "item_not_bookable", notBookable: ["hdy-lipe-roundtrip"] });
    expect(rejected).toEqual(["hdy-lipe-roundtrip"]);
    expect(staleCartItems(items, rejected).map((s) => s.input.id)).toEqual(["a", "b"]);
  });

  it("ignores a malformed body", () => {
    expect(rejectedSlugs(null)).toEqual([]);
    expect(rejectedSlugs({ notBookable: "x" })).toEqual([]);
    expect(rejectedSlugs({ notBookable: [1, "ok"] })).toEqual(["ok"]);
  });
});

describe("bundle upsell (GL-3)", () => {
  it("is hidden while no stay or sea trip can be paid for", () => {
    expect(hasBookablePartnerItems()).toBe(false);
    expect(showBundleUpsell({ th: "x", en: "x" })).toBe(false);
  });

  it("shows once a partner item is bookable, and never without a hint", () => {
    const signed = MARKETPLACE_CATALOG.map((x) => (x.slug === "lipe-4-island-inner-snorkel" ? { ...x, bookable: true } : x));
    expect(showBundleUpsell({ th: "x", en: "x" }, signed)).toBe(true);
    expect(showBundleUpsell(undefined, signed)).toBe(false);
  });

  it("upsell buttons only offer bookable items", () => {
    expect(upsellIfBookable("hdy-lipe-roundtrip")?.slug).toBe("hdy-lipe-roundtrip");
    expect(upsellIfBookable("lipe-4-island-inner-snorkel")).toBeUndefined();
  });
});
