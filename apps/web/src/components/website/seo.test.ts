import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { JOURNAL_ARTICLES } from "@seatoo/domain/journal";
import { ROUTES } from "@seatoo/domain/routes";
import { DISALLOW, STATIC_PATHS, robots, siteUrl, sitemap } from "./seo";

const APP = join(__dirname, "../../app");

/** The page.tsx behind a URL path, in whichever route group it lives. */
function pageFile(path: string) {
  const rel = path === "/" ? "" : path.replace(/^\//, "");
  const hits = ["(website)", "(account)"].map((g) => join(APP, g, rel, "page.tsx")).filter(existsSync);
  expect(hits, `no page for ${path}`).toHaveLength(1);
  return hits[0];
}
const noindex = (file: string) => /index:\s*false/.test(readFileSync(file, "utf8"));

describe("siteUrl", () => {
  it("uses NEXT_PUBLIC_APP_URL without a trailing slash, else seatoo.co", () => {
    expect(siteUrl("https://seatoo.vercel.app/")).toBe("https://seatoo.vercel.app");
    expect(siteUrl("")).toBe("https://seatoo.co");
    expect(siteUrl(undefined)).toBe("https://seatoo.co");
  });
});

describe("robots", () => {
  const r = robots("https://example.test");
  const rule = Array.isArray(r.rules) ? r.rules[0] : r.rules;

  it("keeps private and sign-in areas out of search", () => {
    expect(rule.userAgent).toBe("*");
    expect(rule.disallow).toEqual(["/dashboard", "/account", "/booking/", "/api/", "/login", "/register"]);
  });

  it("still lets the resort application page be indexed", () => {
    expect(rule.allow).toContain("/register/partner");
  });

  it("points at the sitemap on the same origin", () => {
    expect(r.sitemap).toBe("https://example.test/sitemap.xml");
  });
});

describe("sitemap", () => {
  const urls = sitemap("https://example.test").map((e) => e.url);
  const paths = urls.map((u) => new URL(u).pathname);

  it("lists every journal article and the indexable pages, once each", () => {
    for (const a of JOURNAL_ARTICLES) expect(paths).toContain(`/journal/${a.slug}`);
    for (const p of STATIC_PATHS) expect(paths).toContain(p);
    expect(new Set(urls).size).toBe(urls.length);
    expect(urls.every((u) => u.startsWith("https://example.test"))).toBe(true);
  });

  it("W-2: lists /islands and every island page from routes.ts", () => {
    expect(paths).toContain("/islands");
    for (const r of ROUTES) expect(paths).toContain(`/islands/${r.id}`);
    expect(noindex(join(APP, "(website)/islands/[island]/page.tsx"))).toBe(false);
  });

  it("lists no noindex page", () => {
    for (const p of STATIC_PATHS) expect(noindex(pageFile(p)), p).toBe(false);
    expect(noindex(join(APP, "(website)/journal/[slug]/page.tsx"))).toBe(false);
    // Known noindex pages really are noindex, so they must stay out.
    for (const p of ["/brand", "/login", "/register", "/account"]) {
      expect(noindex(pageFile(p)), p).toBe(true);
      expect(paths).not.toContain(p);
    }
    expect(noindex(join(APP, "(website)/r/[resort]/page.tsx"))).toBe(true);
    expect(paths.some((p) => p.startsWith("/r/"))).toBe(false);
  });

  it("lists nothing robots.txt blocks (except the allowed partner page)", () => {
    const blocked = paths.filter((p) => p !== "/register/partner" && DISALLOW.some((d) => p.startsWith(d)));
    expect(blocked).toEqual([]);
  });
});
