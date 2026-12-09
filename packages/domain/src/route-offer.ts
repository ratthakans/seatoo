/**
 * What the guest sees about an island route, shared by the website and GET /api/v1/routes so the
 * app never keeps its own copy of prices, times or seasons (W6 follow-up, 2026-12-10).
 *
 * Safe to import from client components.
 */
import { AUTO_OPS_CONFIG, CONCIERGE, CUTOFF_CONFIG, connectionCutoff } from "./concierge";
import { OVERNIGHT_CAP_PER_ROOM } from "./guarantee";
import { ROUTES, type IslandRoute, type Region, type RouteId } from "./routes";
import { seasonOf } from "./sea";
import type { LText } from "./types";

/**
 * What a `live` island sells today. Only Koh Lipe has a signed product, so only Koh Lipe has an offer —
 * a route switched to `live` without an entry here shows "Book" but no price.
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
  /** Usual van time airport → pier and boat time pier → island, minutes. */
  vanMin: number;
  boatMin: number;
  /** Guarantee: most we arrange or reimburse for one night near the pier, per room. */
  overnightCapThb: number;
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
    overnightCapThb: OVERNIGHT_CAP_PER_ROOM,
  },
};

export function liveOffer(route: Pick<IslandRoute, "id" | "status">): LiveOffer | null {
  return route.status === "live" ? (LIVE_OFFERS[route.id] ?? null) : null;
}

/** High-season months (1–12) for a sea, from `seasonOf()`. */
export function highSeasonMonths(region: Region): number[] {
  return Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => seasonOf(m, region) === "high");
}

/** GET /api/v1/routes item: the route plus its high season and (live only) offer. */
export type PublicIslandRoute = IslandRoute & { highSeasonMonths: number[]; offer: LiveOffer | null };

export function publicRoutes(routes: IslandRoute[] = ROUTES): PublicIslandRoute[] {
  return routes.map((r) => ({ ...r, highSeasonMonths: highSeasonMonths(r.region), offer: liveOffer(r) }));
}
