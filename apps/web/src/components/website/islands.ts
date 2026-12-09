import { AUTO_OPS_CONFIG, CONCIERGE, CUTOFF_CONFIG, connectionCutoff } from "@seatoo/domain/concierge";
import { loc } from "@seatoo/domain/format";
import { ROUTES, type IslandRoute, type Region, type RouteId } from "@seatoo/domain/routes";
import { seasonOf } from "@seatoo/domain/sea";
import type { LText, Lang } from "@seatoo/domain/types";
import { ISLAND_PHOTOS, groupRoutes } from "./island-status";

/**
 * W-2 / W-3: island pages and home island cards. Pure helpers (tested in islands.test.ts).
 * Every fact comes from `@seatoo/domain` (routes, season rules, the Koh Lipe product). Islands that are not
 * `live` get no price, no boat time and no partner name — only what `routes.ts` says.
 */

export const islandHref = (id: RouteId | string) => `/islands/${id}`;

/** The photo for an island card / hero, or `null` → "no photo" gradient. Never another island's photo. */
export function islandPhoto(id: RouteId): string | null {
  return ISLAND_PHOTOS[id] ?? null;
}

/** "หาดใหญ่ (HDY)" · "Samui (USM) / Surat Thani (URT)". */
export function airportNames(route: Pick<IslandRoute, "airports">, lang: Lang): string {
  return route.airports.map((a) => `${loc(a.name, lang)} (${a.code})`).join(" / ");
}

/** Card line: "บินลง หาดใหญ่ (HDY)" / "Fly into Hat Yai (HDY)". */
export function airportLine(route: Pick<IslandRoute, "airports">, lang: Lang): string {
  return lang === "en" ? `Fly into ${airportNames(route, lang)}` : `บินลง ${airportNames(route, lang)}`;
}

/** Order for lists: live → soon → info (the order inside a group follows ROUTES). */
export function orderedRoutes(routes: readonly IslandRoute[] = ROUTES): IslandRoute[] {
  const g = groupRoutes(routes);
  return [...g.live, ...g.soon, ...g.info];
}

/** Home and footer: islands on the launch plan (live + soon). Travel-info islands only appear on /islands. */
export function homeIslands(routes: readonly IslandRoute[] = ROUTES): IslandRoute[] {
  return orderedRoutes(routes).filter((r) => r.status !== "info");
}

const MONTHS: Record<Lang, string[]> = {
  th: ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."],
  en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
};

/** High-season months (1–12) for a sea, from `seasonOf()`. */
export function highSeasonMonths(region: Region): number[] {
  return Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => seasonOf(m, region) === "high");
}

/** "พ.ย.–เม.ย." / "Nov–Apr": the high season as one range (it wraps over the new year on the Andaman side). */
export function bestSeason(region: Region, lang: Lang): string {
  const months = highSeasonMonths(region);
  if (months.length === 0) return "";
  if (months.length === 12) return lang === "en" ? "All year" : "ทั้งปี";
  const isHigh = (m: number) => months.includes(((m + 11) % 12) + 1);
  const start = months.find((m) => !isHigh(m - 1)) ?? months[0];
  let end = start;
  while (isHigh(end + 1) && (end % 12) + 1 !== start) end = (end % 12) + 1;
  const name = (m: number) => MONTHS[lang][(((m - 1) % 12) + 12) % 12];
  return start === end ? name(start) : `${name(start)}–${name(end)}`;
}

/**
 * What a `live` island sells today. Only Koh Lipe has a signed product, so only Koh Lipe has a price — a route
 * switched to `live` without an entry here shows "Book" but no price.
 */
export interface LiveOffer {
  priceThb: number;
  /** National park whose fee guests pay on site. */
  parkName: LText;
  parkFeeForeignThb: number;
  parkFeeThaiThb: number;
  /** Latest scheduled landing for the last guaranteed boat, e.g. "09:15" for the 13:30 boat. */
  cutoff: string;
  lastBoat: string;
  vanMin: number;
  boatMin: number;
}

export const LIVE_OFFERS: Partial<Record<RouteId, LiveOffer>> = {
  lipe: {
    priceThb: CONCIERGE.pricePerPerson,
    parkName: { th: "อุทยานแห่งชาติตะรุเตา", en: "Tarutao National Park" },
    parkFeeForeignThb: CONCIERGE.parkFeeIntlOnSite,
    parkFeeThaiThb: CONCIERGE.parkFeeThaiOnSite,
    cutoff: connectionCutoff(CUTOFF_CONFIG.lastGuaranteedBoat),
    lastBoat: CUTOFF_CONFIG.lastGuaranteedBoat,
    vanMin: AUTO_OPS_CONFIG.vanExpectedMin,
    boatMin: AUTO_OPS_CONFIG.boatExpectedMin,
  },
};

export function liveOffer(route: Pick<IslandRoute, "id" | "status">): LiveOffer | null {
  return route.status === "live" ? (LIVE_OFFERS[route.id] ?? null) : null;
}

/** `/book?island=lipe[&date=YYYY-MM-DD]`. */
export function bookHref(id: RouteId, date?: string): string {
  const q = new URLSearchParams({ island: id });
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) q.set("date", date);
  return `/book?${q.toString()}`;
}

/** Home hero: a bookable island goes to /book with the date, any other island to its page. */
export function heroTarget(route: Pick<IslandRoute, "id" | "status">, date?: string): string {
  return route.status === "live" ? bookHref(route.id, date) : islandHref(route.id);
}

/** "~1 ชม. 45 นาที" / "~1 h 45 min". */
export function durationText(min: number, lang: Lang): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (lang === "en") return `~${h ? `${h} h` : ""}${h && m ? " " : ""}${m ? `${m} min` : ""}`;
  return `~${h ? `${h} ชม.` : ""}${h && m ? " " : ""}${m ? `${m} นาที` : ""}`;
}
