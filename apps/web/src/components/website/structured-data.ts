import { CONCIERGE } from "@seatoo/domain/concierge";
import { SUPPORT_PHONE } from "@seatoo/domain/contact";
import { loc } from "@seatoo/domain/format";
import { JOURNAL_CATEGORIES, type JournalArticle } from "@seatoo/domain/journal";
import type { IslandRoute } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";
import { verifiedRating } from "./catalog-display";
import { lipePhoto } from "./island-status";
import type { FaqItem } from "./home-faq-data";

/**
 * V-11: schema.org JSON-LD for the website. Pure builders (tested in structured-data.test.ts);
 * `<JsonLd>` in json-ld.tsx renders them. Only facts we already state on the site — no licence numbers,
 * no address — and the price is read from @seatoo/domain.
 *
 * GL-1: `aggregateRating` is emitted ONLY when the caller passes a rating the server built from SEATOO verified
 * reviews (`withVerifiedRatings`, ≥ MIN_REVIEWS_FOR_RATING). No default, no placeholder — a made-up
 * aggregateRating breaks Google's structured-data spam policy. We never emit `review`.
 */

type Json = Record<string, unknown>;

const CONTEXT = "https://schema.org";
export const BRAND = "SEATOO";

const abs = (base: string, path: string) => (/^https?:\/\//.test(path) ? path : `${base}${path.startsWith("/") ? "" : "/"}${path}`);

/** Stable @id so the offer and articles can point at the one organisation node. */
export const orgId = (base: string) => `${base}/#organization`;

/** Hreflang-style language tag for `inLanguage`. */
const langTag = (lang: Lang) => (lang === "en" ? "en" : "th");

export function organizationLd(base: string, lang: Lang): Json {
  return {
    "@context": CONTEXT,
    "@type": "TravelAgency",
    "@id": orgId(base),
    name: BRAND,
    url: base,
    logo: abs(base, "/brand/seatoo-mark.svg"),
    image: abs(base, "/images/hero-lipe.jpg"),
    description: loc(
      {
        th: "ไปทะเล ไม่ต้องคิดเอง — รถตู้จาก Gate 4 และสปีดโบ๊ทจากสนามบินหาดใหญ่ ผ่านท่าเรือปากบารา (SEATOO Pier Host) ถึงหน้าหาดบนเกาะหลีเป๊ะ",
        en: "The sea, sorted — van from Gate 4 and speedboat from Hat Yai airport via Pak Bara pier (SEATOO Pier Host) to the beach on Koh Lipe.",
      },
      lang,
    ),
    telephone: SUPPORT_PHONE,
    areaServed: ["Hat Yai", "Pak Bara", "Koh Lipe"],
    contactPoint: {
      "@type": "ContactPoint",
      telephone: SUPPORT_PHONE,
      contactType: "customer service",
      availableLanguage: ["Thai", "English"],
    },
  };
}

/** The one thing we sell today: the HDY → Pak Bara → Koh Lipe round trip. */
export function transferOfferLd(base: string, lang: Lang, verified?: { rating?: number; reviews?: number }): Json {
  const rating = verified ? verifiedRating(verified) : null;
  return {
    "@context": CONTEXT,
    "@type": "Product",
    "@id": `${base}/#transfer`,
    sku: CONCIERGE.id,
    name: loc(CONCIERGE.name, lang),
    description: CONCIERGE.included.map((x) => loc(x, lang)).join(" · "),
    image: abs(base, "/images/hero-lipe.jpg"),
    brand: { "@type": "Brand", name: BRAND },
    offers: {
      "@type": "Offer",
      price: CONCIERGE.pricePerPerson,
      priceCurrency: "THB",
      url: abs(base, "/planner"),
      seller: { "@id": orgId(base) },
    },
    ...(rating
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.value,
            reviewCount: rating.reviews,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };
}

export function faqLd(items: FaqItem[], lang: Lang): Json {
  return {
    "@context": CONTEXT,
    "@type": "FAQPage",
    inLanguage: langTag(lang),
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: loc(it.q, lang),
      acceptedAnswer: { "@type": "Answer", text: loc(it.a, lang) },
    })),
  };
}

export function articleLd(article: JournalArticle, base: string, lang: Lang): Json {
  const url = abs(base, `/journal/${encodeURIComponent(article.slug)}`);
  const cat = JOURNAL_CATEGORIES.find((c) => c.id === article.category);
  return {
    "@context": CONTEXT,
    "@type": "Article",
    headline: loc(article.title, lang),
    description: loc(article.excerpt, lang),
    image: [abs(base, lipePhoto(article.image))],
    datePublished: article.publishedAt,
    dateModified: article.publishedAt,
    inLanguage: langTag(lang),
    articleSection: cat ? loc(cat.label, lang) : article.category,
    author: { "@type": "Organization", name: article.author },
    publisher: { "@type": "Organization", "@id": orgId(base), name: BRAND, logo: abs(base, "/brand/seatoo-mark.svg") },
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    url,
  };
}

/**
 * W-2: an island page as a schema.org TouristDestination — only facts from `routes.ts` (name, province,
 * summary, zones). No geo: `seaCoords` is open water for the forecast, not the island. No offer here: the bookable product has its own Product node.
 */
export function touristDestinationLd(route: IslandRoute, base: string, lang: Lang, image?: string | null): Json {
  const url = abs(base, `/islands/${route.id}`);
  return {
    "@context": CONTEXT,
    "@type": "TouristDestination",
    "@id": `${url}#destination`,
    name: loc(route.island, lang),
    description: loc(route.summary, lang),
    url,
    inLanguage: langTag(lang),
    ...(image ? { image: abs(base, image) } : {}),
    containedInPlace: {
      "@type": "AdministrativeArea",
      name: loc(route.province, lang),
      containedInPlace: { "@type": "Country", name: "Thailand" },
    },
    includesAttraction: route.zones.map((z) => ({ "@type": "TouristAttraction", name: loc(z.name, lang) })),
  };
}

/**
 * JSON for a `<script type="application/ld+json">`. `<` is escaped so text can never close the
 * script tag; U+2028/2029 are escaped for old JS parsers. The result still parses to the same data.
 */
export function serializeJsonLd(data: Json | Json[]) {
  return JSON.stringify(data)
    .replace(/</g, "\\u003c")
    .replace(/\u2028/g, "\\u2028")
    .replace(/\u2029/g, "\\u2029");
}
