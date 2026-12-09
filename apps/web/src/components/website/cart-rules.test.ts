import { describe, expect, it } from "vitest";
import { MARKETPLACE_CATALOG } from "@seatoo/domain/marketplace";
import {
  bookingFlowCartItems,
  hasBookablePartnerItems,
  rejectedSlugs,
  showBundleUpsell,
  splitCart,
  staleCartItems,
  upsellIfBookable,
} from "./cart-rules";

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

  it("upsell buttons only offer bookable items, never the transfer (R-1: that's /book)", () => {
    expect(upsellIfBookable("hdy-lipe-roundtrip")).toBeUndefined();
    expect(upsellIfBookable("lipe-4-island-inner-snorkel")).toBeUndefined();
  });
});

describe("transfer lines go to /book (R-1)", () => {
  const transfer = { id: "t", itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2030-01-15", pax: 2 };
  const snorkel = { id: "s", itemSlug: "lipe-4-island-inner-snorkel", optionId: "join-in", date: "2030-01-16", pax: 2 };
  const van = { id: "v", itemSlug: "hdy-pak-bara-van", optionId: "x", date: "2030-01-15", pax: 2 };

  it("every transfer line (bookable or not) is a booking-flow line", () => {
    expect(bookingFlowCartItems([transfer, snorkel, van]).map((x) => x.input.id)).toEqual(["t", "v"]);
  });

  it("an old cart with only the transfer has nothing payable", () => {
    const split = splitCart([transfer]);
    expect(split.payable).toEqual([]);
    expect(split.bookingFlow.map((x) => x.input.id)).toEqual(["t"]);
    expect(split.stale).toEqual([]);
  });

  it("each line lands in exactly one group", () => {
    const split = splitCart([transfer, snorkel, van]);
    expect(split.bookingFlow.map((x) => x.input.id)).toEqual(["t", "v"]);
    expect(split.stale.map((x) => x.input.id)).toEqual(["s"]);
    expect(split.payable).toEqual([]);
  });

  it("the server's 409 use_booking_flow list wins over the local catalog", () => {
    const signedSnorkel = { ...snorkel, itemSlug: "some-signed-item" };
    const flow = rejectedSlugs({ error: "use_booking_flow", notBookable: ["some-signed-item"] });
    const split = splitCart([signedSnorkel], { useBookingFlow: flow });
    expect(split.bookingFlow.map((x) => x.input.id)).toEqual(["s"]);
    expect(split.payable).toEqual([]);
  });
});

describe("guest view in the cart (A2 / R-24)", () => {
  it("a hidden (unsigned) stay in an old cart is stale with no catalog item — so no name or price can show", () => {
    const stay = { id: "h", itemSlug: "stay-idyllic-concept", optionId: "x", date: "2030-01-16", pax: 2 };
    const split = splitCart([stay]);
    expect(split.stale.map((x) => x.input.id)).toEqual(["h"]);
    expect(split.stale[0].item).toBeUndefined();
    expect(split.payable).toEqual([]);
    expect(upsellIfBookable("stay-idyllic-concept")).toBeUndefined();
  });
});
