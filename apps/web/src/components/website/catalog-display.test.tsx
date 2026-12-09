import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { errorText, label } from "@seatoo/design-tokens";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { findCatalogItem, findGuestCatalogItem, listCatalog, MIN_REVIEWS_FOR_RATING, type CatalogItem } from "@seatoo/domain/marketplace";
import { canBook, hideOnRequestLine, priceOnRequest, shownLines, verifiedRating, whatsappEnquiryUrl } from "./catalog-display";
import { EnquireOnWhatsApp } from "./enquire-whatsapp";
import { ItemDetailBookingCard } from "./item-detail-client";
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

describe("ItemEnquireCard (GL-2 / R-24)", () => {
  it("on-request item: WhatsApp only — no price, no options, no cart, checkout or date picker", () => {
    const guestSnorkel = findGuestCatalogItem(snorkel.slug)!;
    expect(priceOnRequest(guestSnorkel)).toBe(true);
    for (const lang of ["th", "en"] as const) {
      const html = renderToStaticMarkup(<ItemEnquireCard item={guestSnorkel} lang={lang} />);
      expect(html).toContain('data-testid="enquire-whatsapp"');
      expect(html).not.toContain("฿");
      for (const o of snorkel.options) expect(html).not.toContain(o.name[lang]);
      expect(html).not.toMatch(/Add to Trip Cart|เพิ่มลงตะกร้า|Checkout Now|ไปหน้าชำระเงิน|type="date"/);
      expect(html).not.toContain("<button");
    }
  });
});

describe("R-24: guest catalog view on the website", () => {
  it("unsigned stays are not in the guest catalog and their page lookup is empty", () => {
    expect(listCatalog({ kind: "stay" }).filter((x) => !x.bookable)).toEqual([]);
    expect(findGuestCatalogItem("stay-idyllic-concept")).toBeUndefined();
    // every item the explorer / related lists can link to has a page
    for (const item of listCatalog({})) expect(findGuestCatalogItem(item.slug), item.slug).toBeDefined();
  });

  it("hides guide ratios and confirmation times on on-request items only", () => {
    const scuba = findGuestCatalogItem("lipe-scuba-discover-fun-dive")!;
    expect(scuba.subtitle.en).not.toMatch(/\d:\d/); // the domain guest view already strips it (R-24)
    expect(hideOnRequestLine(scuba, { th: "กลุ่มเล็ก (สูงสุด 4:1)", en: "Small groups (max 4:1)" })).toBe(true);
    expect(shownLines(scuba, scuba.badges)).toEqual([]);
    expect(hideOnRequestLine(scuba, { th: "เรือรอบ 09:30 / 11:30", en: "09:30 / 11:30 boats" })).toBe(false);
    expect(hideOnRequestLine(scuba, { th: "x", en: "Room confirmed within 2 hours" })).toBe(true);
    expect(hideOnRequestLine(core, { th: "ยืนยันใน 2 ชม.", en: "Confirm in 2 h" })).toBe(false);
  });

  it("explorer: no price, ratio or confirmation time on on-request cards; no empty stay tab", () => {
    for (const lang of ["th", "en"] as const) {
      const html = renderToStaticMarkup(<MarketplaceExplorer lang={lang} initialKind="stay" />);
      expect(html).not.toContain("data-stay-card");
      expect(html).toContain("data-catalog-card"); // fell back to "All"
      expect(html).not.toMatch(/ที่พักติดหาด<\/span>|>Stays<\/span>/);
      const acts = renderToStaticMarkup(<MarketplaceExplorer lang={lang} initialKind="activity" />);
      expect(acts).toContain("data-price-on-request");
      expect(acts).not.toMatch(/\b\d:1\b|Confirm in 2 h|ยืนยันใน 2 ชม/);
      expect(acts).not.toMatch(/(Ref\.|ราคาอ้างอิง)\s*(<!-- -->)?\s*฿/);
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

  it("transfer search (R-1): the core transfer links to /book with date + travellers, no cart, no one-way toggle", () => {
    const html = renderToStaticMarkup(<TransferSearchWidget lang="en" defaultDate="2030-01-15" />);
    // HDY → Lipe matches the core round trip + 2 one-way legs that aren't bookable yet.
    expect(html).not.toMatch(/Add to (Trip )?Cart/);
    expect(html).not.toMatch(/One-way/);
    expect(html.match(/data-testid="transfer-book-link"/g)).toHaveLength(1);
    expect(html).toContain('href="/book?date=2030-01-15&amp;pax=2"');
    expect(html.match(/data-testid="enquire-whatsapp"/g)!.length).toBeGreaterThanOrEqual(1);
    expect(html).not.toMatch(/8%|Bundle Savings/);
  });

  it("transfer PDP (R-1): booking card is a /book link, never add-to-cart or instant checkout", () => {
    const html = renderToStaticMarkup(<ItemDetailBookingCard item={core} lang="th" defaultDate="2030-01-15" />);
    expect(html).toContain('data-testid="item-transfer-book-card"');
    expect(html).toContain('href="/book?date=2030-01-15&amp;pax=2"');
    expect(html).toContain(errorText("use_booking_flow", "th"));
    expect(html).not.toMatch(/เพิ่มลงตะกร้า|Add to Trip Cart|Instant Checkout|ไปหน้าชำระเงิน/);
  });

  it("transfer PDP (R-1): any transfer item gets the /book card", () => {
    const van = findCatalogItem("hdy-pak-bara-van")!;
    const html = renderToStaticMarkup(<ItemDetailBookingCard item={{ ...van, bookable: true }} lang="en" defaultDate="2030-01-15" />);
    expect(html).toContain('data-testid="item-transfer-book-card"');
    expect(html).not.toMatch(/Add to Trip Cart/);
  });
});

it("a CatalogItem with a server-attached verified rating is the only way to get stars", () => {
  const rated: CatalogItem = { ...core, rating: 4.7, reviews: 9 };
  expect(verifiedRating(rated)).toEqual({ value: 4.7, reviews: 9 });
});
