import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { listCatalog } from "@seatoo/domain/marketplace";
import { ROUTES, routeById } from "@seatoo/domain/routes";
import { PHOTO_ISLAND } from "./island-status";
import {
  LIVE_OFFERS,
  airportLine,
  bestSeason,
  bookHref,
  durationText,
  heroTarget,
  highSeasonMonths,
  homeIslands,
  islandPhoto,
  liveOffer,
  orderedRoutes,
} from "./islands";

vi.mock("@/components/shared/providers", () => ({ useT: () => ({ lang: "th", t: (th: string) => th }) }));

const { waitlistBody } = await import("./island-waitlist");
const { IslandTrips, TRIPS_SHOWN, splitTrips } = await import("./island-trips");

const lipe = routeById("lipe")!;
const tao = routeById("tao")!;
const chang = routeById("chang")!;

describe("island lists (W-2 / W-3)", () => {
  it("orders live → soon → info and keeps every route", () => {
    const order = orderedRoutes().map((r) => r.status);
    expect(order.length).toBe(ROUTES.length);
    expect(order.indexOf("soon")).toBeGreaterThan(order.lastIndexOf("live"));
    expect(order.indexOf("info")).toBeGreaterThan(order.lastIndexOf("soon"));
  });

  it("home shows live + soon islands, never the travel-info island", () => {
    const ids = homeIslands().map((r) => r.id);
    expect(ids).toContain("lipe");
    expect(ids).not.toContain("chang");
    expect(ids.length).toBe(ROUTES.filter((r) => r.status !== "info").length);
  });

  it("airport line comes from routes.ts", () => {
    expect(airportLine(lipe, "th")).toBe("บินลง หาดใหญ่ (HDY)");
    expect(airportLine(tao, "en")).toBe("Fly into Chumphon (CJM) / Samui (USM)");
  });

  it("island photos are that island's own, or none", () => {
    for (const r of ROUTES) {
      const p = islandPhoto(r.id);
      if (p) expect(PHOTO_ISLAND[p]).toBe(r.id);
    }
    expect(islandPhoto("chang")).toBeNull();
  });
});

describe("season (from seasonOf)", () => {
  it("Andaman high season wraps over the new year", () => {
    expect(highSeasonMonths("andaman")).toEqual([1, 2, 3, 4, 11, 12]);
    expect(bestSeason("andaman", "en")).toBe("Nov–Apr");
    expect(bestSeason("andaman", "th")).toBe("พ.ย.–เม.ย.");
  });

  it("Gulf high season is Feb–Sep", () => {
    expect(bestSeason("gulf", "en")).toBe("Feb–Sep");
  });
});

describe("booking targets", () => {
  it("only a live island with a signed product has a price — Koh Lipe, from CONCIERGE", () => {
    expect(liveOffer(lipe)?.priceThb).toBe(CONCIERGE.pricePerPerson);
    expect(liveOffer(tao)).toBeNull();
    expect(liveOffer(chang)).toBeNull();
    expect(Object.keys(LIVE_OFFERS)).toEqual(["lipe"]);
  });

  it("hero: live island → /book with the date, soon island → its page", () => {
    expect(heroTarget(lipe, "2027-01-15")).toBe("/book?island=lipe&date=2027-01-15");
    expect(heroTarget(lipe, "")).toBe("/book?island=lipe");
    expect(heroTarget(tao, "2027-01-15")).toBe("/islands/tao");
    expect(bookHref("lipe", "not-a-date")).toBe("/book?island=lipe");
  });

  it("formats durations", () => {
    expect(durationText(105, "en")).toBe("~1 h 45 min");
    expect(durationText(120, "th")).toBe("~2 ชม.");
  });
});

describe("waitlist body (POST /api/v1/waitlist)", () => {
  it("sends email or phone with consent and the honeypot", () => {
    expect(waitlistBody("tao", " a@b.co ", "en")).toMatchObject({
      route: "tao",
      email: "a@b.co",
      phone: undefined,
      consent: true,
      website: "",
    });
    expect(waitlistBody("kood", "0812345678", "th")).toMatchObject({ route: "kood", phone: "0812345678", email: undefined, lang: "th" });
  });
});

describe("Koh Lipe trips (guest catalog view)", () => {
  it("bookable items link to /book; on-request items show no price and ask on WhatsApp", () => {
    const html = renderToStaticMarkup(<IslandTrips route="lipe" lang="en" />);
    const items = listCatalog({ route: "lipe" });
    for (const i of items) expect(html).toContain(`data-catalog-card="${i.slug}"`);
    if (items.some((i) => i.bookable)) expect(html).toContain('href="/book?island=lipe"');
    for (const i of items.filter((x) => x.priceOnRequest)) {
      const start = html.indexOf(`data-catalog-card="${i.slug}"`);
      const card = html.slice(start, html.indexOf("</li>", start));
      expect(card).not.toMatch(/฿\d/);
      expect(card).toContain("data-price-on-request");
      expect(card).toContain('data-testid="enquire-whatsapp"');
    }
  });

  it("W-5: shows the bookable item + at most 3 trips; the rest sit behind 'See all trips'", () => {
    const items = listCatalog({ route: "lipe" });
    const { bookable, first, more } = splitTrips(items);
    expect(first.length).toBeLessThanOrEqual(TRIPS_SHOWN);
    expect(bookable.length + first.length + more.length).toBe(items.length);
    const html = renderToStaticMarkup(<IslandTrips route="lipe" lang="th" />);
    const open = html.indexOf('data-testid="island-trips-more"');
    if (more.length > 0) {
      expect(open).toBeGreaterThan(0);
      expect(html).toContain(`ดูทริปทั้งหมด (${items.length})`);
      for (const i of more) expect(html.indexOf(`data-catalog-card="${i.slug}"`)).toBeGreaterThan(open);
    }
    for (const i of [...bookable, ...first]) {
      const at = html.indexOf(`data-catalog-card="${i.slug}"`);
      expect(at).toBeGreaterThan(-1);
      if (open > 0) expect(at).toBeLessThan(open);
    }
  });

  it("a soon island has no trips list", () => {
    expect(renderToStaticMarkup(<IslandTrips route="tao" lang="th" />)).toBe("");
  });
});

/** W-3 honest copy: no claims the plan forbids, on the pages this ticket rebuilt. */
describe("honest copy on home and island pages", () => {
  const SRC = fileURLToPath(new URL("../..", import.meta.url));
  const files = [
    "app/(website)/page.tsx",
    "app/(website)/islands/page.tsx",
    "app/(website)/islands/[island]/page.tsx",
    "components/shared/shell.tsx",
    // W-5: the rewritten short pages.
    "app/(website)/how-it-works/page.tsx",
    "app/(website)/guarantee/page.tsx",
    "app/(website)/for-resorts/page.tsx",
    "components/website/island-trips.tsx",
    "components/booking/guarantee-note.tsx",
  ];
  it.each(files)("%s", (f) => {
    const text = readFileSync(`${SRC}/${f}`, "utf8");
    expect(text).not.toMatch(
      /cashless|ไร้เงินสด|ไม่ต้องใช้เงินสด|100%|every hand-off|ทุกจุดต่อ|Seamless Arrival Guarantee|VIP|Best seller|insurance|ประกันภัย|Pier Host|Concierge/i,
    );
  });
});
