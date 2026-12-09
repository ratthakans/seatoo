import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { label } from "@seatoo/design-tokens";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { findCatalogItem, listCatalog, MIN_REVIEWS_FOR_RATING, type CatalogItem } from "@seatoo/domain/marketplace";
import { canBook, verifiedRating, whatsappEnquiryUrl } from "./catalog-display";
import { EnquireOnWhatsApp } from "./enquire-whatsapp";
import { ItemEnquireCard } from "./item-enquire-card";
import { MarketplaceExplorer } from "./marketplace-explorer";
import { TransferSearchWidget } from "./transfer-search-widget";

const snorkel = findCatalogItem("lipe-4-island-inner-snorkel")!;
const core = findCatalogItem("hdy-lipe-roundtrip")!;

describe("verifiedRating (GL-1)", () => {
  it("shows nothing when the item has no rating (domain items never do)", () => {
    for (const item of listCatalog({})) expect(verifiedRating(item)).toBeNull();
    expect(verifiedRating({})).toBeNull();
  });

  it("shows nothing for fewer than MIN_REVIEWS_FOR_RATING reviews or a missing half", () => {
    expect(verifiedRating({ rating: 4.8, reviews: MIN_REVIEWS_FOR_RATING - 1 })).toBeNull();
    expect(verifiedRating({ rating: 4.8 })).toBeNull();
    expect(verifiedRating({ reviews: 12 })).toBeNull();
    expect(verifiedRating({ rating: 0, reviews: 12 })).toBeNull();
    expect(verifiedRating({ rating: Number.NaN, reviews: 12 })).toBeNull();
  });

  it("passes a real verified rating through unchanged", () => {
    expect(verifiedRating({ rating: 4.6, reviews: MIN_REVIEWS_FOR_RATING })).toEqual({ value: 4.6, reviews: MIN_REVIEWS_FOR_RATING });
  });
});

describe("canBook / whatsappEnquiryUrl (GL-2)", () => {
  it("only the core transfer is bookable today", () => {
    expect(canBook(core)).toBe(true);
    expect(canBook(snorkel)).toBe(false);
    expect(
      listCatalog({})
        .filter(canBook)
        .map((x) => x.slug),
    ).toEqual(["hdy-lipe-roundtrip"]);
  });

  it("links to SUPPORT_WHATSAPP with the item title pre-filled", () => {
    const url = whatsappEnquiryUrl("4-Island Snorkel", "en");
    expect(url.startsWith(`${SUPPORT_WHATSAPP}?text=`)).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toContain("4-Island Snorkel");
    expect(decodeURIComponent(whatsappEnquiryUrl("ดำน้ำ", "th").split("text=")[1])).toContain("ดำน้ำ");
  });

  it("EnquireOnWhatsApp renders the WhatsApp link and the 'opens soon' note in both languages", () => {
    const th = renderToStaticMarkup(<EnquireOnWhatsApp title="X" lang="th" />);
    expect(th).toContain(label("action.ask_whatsapp", "th"));
    expect(th).toContain("เปิดจองออนไลน์เร็วๆ นี้");
    expect(th).toContain(`href="${SUPPORT_WHATSAPP}?text=`);
    const en = renderToStaticMarkup(<EnquireOnWhatsApp title="X" lang="en" showNote={false} />);
    expect(en).toContain(label("action.ask_whatsapp", "en"));
    expect(en).not.toContain("opens soon");
  });
});

describe("ItemEnquireCard (GL-2)", () => {
  it("shows the reference price and WhatsApp — no cart, checkout or date picker", () => {
    for (const lang of ["th", "en"] as const) {
      const html = renderToStaticMarkup(<ItemEnquireCard item={snorkel} lang={lang} />);
      expect(html).toContain('data-testid="enquire-whatsapp"');
      expect(html).toContain(`฿${snorkel.priceFrom.toLocaleString("en-US")}`);
      expect(html).not.toMatch(/Add to Trip Cart|เพิ่มลงตะกร้า|Checkout Now|ไปหน้าชำระเงิน|type="date"/);
      expect(html).not.toContain("<button");
    }
  });
});

describe("Explore and transfer search cards (GL-1 / GL-2)", () => {
  it("activity cards: WhatsApp, no stars, no add-to-cart", () => {
    const html = renderToStaticMarkup(<MarketplaceExplorer lang="en" initialKind="activity" />);
    expect(html).toContain(`data-catalog-card="${snorkel.slug}"`);
    expect(html).toContain(label("action.ask_whatsapp", "en"));
    expect(html).not.toMatch(/Add to (Trip )?Cart/);
    expect(html).not.toContain("fill-amber-400");
  });

  it("transfer search: the core transfer keeps 'Add to Cart', the others become enquire-only", () => {
    const html = renderToStaticMarkup(<TransferSearchWidget lang="en" defaultDate="2030-01-15" />);
    // HDY → Lipe matches the core round trip + 2 one-way legs that aren't bookable yet.
    expect(html.match(/Add to Cart/g)).toHaveLength(1);
    expect(html.match(/data-testid="enquire-whatsapp"/g)!.length).toBeGreaterThanOrEqual(1);
    expect(html).not.toMatch(/8%|Bundle Savings/);
  });
});

it("a CatalogItem with a server-attached verified rating is the only way to get stars", () => {
  const rated: CatalogItem = { ...core, rating: 4.7, reviews: 9 };
  expect(verifiedRating(rated)).toEqual({ value: 4.7, reviews: 9 });
});
