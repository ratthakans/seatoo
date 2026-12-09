import type { MetadataRoute } from "next";
import { JOURNAL_ARTICLES } from "@seatoo/domain/journal";
import { ROUTES } from "@seatoo/domain/routes";

/**
 * W-7: robots.txt + sitemap.xml, built here so ci:website tests them; `app/robots.ts` and
 * `app/sitemap.ts` only call these.
 */

export const FALLBACK_SITE_URL = "https://seatoo.co";

/** Public origin, no trailing slash. NEXT_PUBLIC_APP_URL wins (same as the API's links). */
export function siteUrl(env: string | undefined = process.env.NEXT_PUBLIC_APP_URL) {
  return (env?.trim() || FALLBACK_SITE_URL).replace(/\/+$/, "");
}

/** Signed-in areas, tickets (the code is the guest's ticket), the API and the sign-in pages. */
export const DISALLOW = ["/dashboard", "/account", "/booking/", "/api/", "/login", "/register"];
/** `/register` above would also block the resort application page — that one may be indexed. */
export const ALLOW = ["/", "/register/partner"];

/**
 * Indexable static pages. Pages with `robots: { index: false }` (/brand, /r/[resort], /booking,
 * /login, /register, /account) stay out — seo.test.ts checks each page file.
 */
export const STATIC_PATHS = [
  "/",
  "/islands",
  "/how-it-works",
  "/planner",
  "/guarantee",
  "/for-resorts",
  "/register/partner",
  "/journal",
  "/terms",
  "/privacy",
] as const;

export function robots(base = siteUrl()): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: ALLOW, disallow: DISALLOW },
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}

export function sitemap(base = siteUrl()): MetadataRoute.Sitemap {
  const pages: MetadataRoute.Sitemap = STATIC_PATHS.map((path) => ({
    url: path === "/" ? base : `${base}${path}`,
    changeFrequency: "weekly",
    priority: path === "/" ? 1 : 0.7,
  }));
  // W-2: one page per island in routes.ts (live, soon and travel-info).
  const islands: MetadataRoute.Sitemap = ROUTES.map((r) => ({
    url: `${base}/islands/${r.id}`,
    changeFrequency: "weekly",
    priority: r.status === "live" ? 0.9 : 0.6,
  }));
  const articles: MetadataRoute.Sitemap = JOURNAL_ARTICLES.map((a) => ({
    url: `${base}/journal/${encodeURIComponent(a.slug)}`,
    lastModified: a.publishedAt,
    changeFrequency: "monthly",
    priority: 0.5,
  }));
  return [...pages, ...islands, ...articles];
}
