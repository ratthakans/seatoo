import { describe, expect, it } from "vitest";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { JOURNAL_ARTICLES } from "@seatoo/domain/journal";
import { HOME_FAQS } from "./home-faq-data";
import { lipePhoto } from "./island-status";
import { articleLd, faqLd, organizationLd, orgId, serializeJsonLd, transferOfferLd } from "./structured-data";

const BASE = "https://example.test";
const roundTrip = (x: unknown) => JSON.parse(serializeJsonLd(x as Record<string, unknown>));

describe("organizationLd", () => {
  it.each(["th", "en"] as const)("is a TravelAgency with absolute URLs (%s)", (lang) => {
    const o = organizationLd(BASE, lang);
    expect(o["@context"]).toBe("https://schema.org");
    expect(o["@type"]).toBe("TravelAgency");
    expect(o["@id"]).toBe(orgId(BASE));
    expect(o.url).toBe(BASE);
    expect(String(o.logo)).toMatch(/^https:\/\/example\.test\//);
    expect(o.description).toBeTruthy();
  });

  it("claims no rating, licence or address we don't have", () => {
    const keys = Object.keys(organizationLd(BASE, "en"));
    for (const k of ["aggregateRating", "review", "address", "hasCredential"]) expect(keys).not.toContain(k);
  });

  it("has no rating anywhere in the home page JSON-LD (GL-1)", () => {
    const all = serializeJsonLd([organizationLd(BASE, "th"), transferOfferLd(BASE, "th"), faqLd(HOME_FAQS, "th")]);
    expect(all).not.toMatch(/aggregateRating|AggregateRating|ratingValue|"review"/);
  });
});

describe("transferOfferLd", () => {
  it("prices the transfer from @seatoo/domain in THB and links to /planner", () => {
    const p = transferOfferLd(BASE, "th");
    const offer = p.offers as Record<string, unknown>;
    expect(p["@type"]).toBe("Product");
    expect(offer["@type"]).toBe("Offer");
    expect(offer.price).toBe(CONCIERGE.pricePerPerson);
    expect(offer.priceCurrency).toBe("THB");
    expect(offer.url).toBe(`${BASE}/planner`);
    expect(offer.seller).toEqual({ "@id": orgId(BASE) });
  });

  it("emits no aggregateRating or review by default — never a made-up rating (GL-1)", () => {
    for (const lang of ["th", "en"] as const) {
      const json = serializeJsonLd(transferOfferLd(BASE, lang));
      expect(json).not.toContain("aggregateRating");
      expect(json).not.toContain("AggregateRating");
      expect(json).not.toContain('"review');
    }
  });

  it("emits no aggregateRating for too few or incomplete verified reviews", () => {
    expect(transferOfferLd(BASE, "en", { rating: 4.9, reviews: 4 })).not.toHaveProperty("aggregateRating");
    expect(transferOfferLd(BASE, "en", { rating: 4.9 })).not.toHaveProperty("aggregateRating");
    expect(transferOfferLd(BASE, "en", {})).not.toHaveProperty("aggregateRating");
  });

  it("emits aggregateRating only from real verified data passed in", () => {
    const p = transferOfferLd(BASE, "en", { rating: 4.6, reviews: 12 });
    expect(p.aggregateRating).toEqual({ "@type": "AggregateRating", ratingValue: 4.6, reviewCount: 12, bestRating: 5, worstRating: 1 });
    expect(p).not.toHaveProperty("review");
  });

  it("names the product in the page language", () => {
    expect(transferOfferLd(BASE, "en").name).toBe(CONCIERGE.name.en);
    expect(transferOfferLd(BASE, "th").name).toBe(CONCIERGE.name.th);
  });
});

describe("faqLd", () => {
  it("has one Question per FAQ with the same words as the page", () => {
    for (const lang of ["th", "en"] as const) {
      const f = faqLd(HOME_FAQS, lang);
      const qs = f.mainEntity as { "@type": string; name: string; acceptedAnswer: { "@type": string; text: string } }[];
      expect(f["@type"]).toBe("FAQPage");
      expect(qs).toHaveLength(HOME_FAQS.length);
      qs.forEach((q, i) => {
        expect(q["@type"]).toBe("Question");
        expect(q.name).toBe(HOME_FAQS[i].q[lang]);
        expect(q.acceptedAnswer["@type"]).toBe("Answer");
        expect(q.acceptedAnswer.text).toBe(HOME_FAQS[i].a[lang]);
      });
    }
  });

  it("covers what's included, the park fee and a late flight", () => {
    const en = HOME_FAQS.map((f) => f.q.en).join("\n");
    expect(en).toMatch(/include/);
    expect(en).toMatch(/park fee/);
    expect(en).toMatch(/delayed/);
    const parkAnswer = HOME_FAQS.find((f) => /park fee/.test(f.q.en))!.a.en;
    expect(parkAnswer).toContain(`฿${CONCIERGE.parkFeeIntlOnSite}`);
    expect(parkAnswer).toContain(`฿${CONCIERGE.parkFeeThaiOnSite}`);
  });
});

describe("articleLd", () => {
  it("builds an Article for every journal post", () => {
    for (const a of JOURNAL_ARTICLES) {
      const ld = articleLd(a, BASE, "th");
      expect(ld["@type"]).toBe("Article");
      expect(ld.headline).toBe(a.title.th);
      expect(ld.datePublished).toBe(a.publishedAt);
      expect(ld.url).toBe(`${BASE}/journal/${encodeURIComponent(a.slug)}`);
      // R-10: never another island's photo for a Koh Lipe article.
      expect((ld.image as string[])[0]).toBe(`${BASE}${lipePhoto(a.image)}`);
      expect(ld.inLanguage).toBe("th");
    }
    expect(articleLd(JOURNAL_ARTICLES[0], BASE, "en").headline).toBe(JOURNAL_ARTICLES[0].title.en);
  });
});

describe("serializeJsonLd", () => {
  it("round-trips every builder to the same data", () => {
    const all = [
      organizationLd(BASE, "th"),
      transferOfferLd(BASE, "en"),
      faqLd(HOME_FAQS, "th"),
      ...JOURNAL_ARTICLES.map((a) => articleLd(a, BASE, "en")),
    ];
    for (const d of all) expect(roundTrip(d)).toEqual(d);
  });

  it("cannot break out of the script tag", () => {
    const s = serializeJsonLd({ name: "</script><script>alert(1)</script>\u2028" });
    expect(s).not.toContain("<");
    expect(s).not.toContain("\u2028");
    expect(JSON.parse(s).name).toBe("</script><script>alert(1)</script>\u2028");
  });
});
