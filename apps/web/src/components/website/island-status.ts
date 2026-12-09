import type { CSSProperties } from "react";
import { label, toneOf } from "@seatoo/design-tokens";
import type { IslandRoute, RouteId, RouteStatus } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";

/**
 * L-4: how the website shows an island's route status.
 * `live` = bookable · `soon` = on the launch plan (information + waitlist) · `info` = travel information only
 * (no booking, no waitlist, no launch wording — e.g. Koh Chang).
 * Words and colours come from `@seatoo/design-tokens` (`route.*` strings, `route` tones).
 */
export function islandStatusLabel(status: RouteStatus, lang: Lang): string {
  return label(`route.${status}`, lang);
}

/** Token colour for the status (live = ok, soon = warn, info = muted). */
export function islandStatusTone(status: RouteStatus): string {
  return toneOf("route", status);
}

/** Inline styles for the status dot and pill, tinted from the token colour. */
export function islandStatusStyles(status: RouteStatus): { dot: CSSProperties; pill: CSSProperties } {
  const color = islandStatusTone(status);
  return {
    dot: { backgroundColor: color },
    pill: { color, backgroundColor: `color-mix(in srgb, ${color} 12%, white)` },
  };
}

/** Only `soon` routes take waitlist sign-ups (the API answers 409 `waitlist_closed` for `info`). */
export function hasWaitlist(status: RouteStatus): boolean {
  return status === "soon";
}

/** Split routes into the three picker groups — info-only islands never sit under "coming soon". */
export function groupRoutes<T extends Pick<IslandRoute, "status">>(routes: readonly T[]): { live: T[]; soon: T[]; info: T[] } {
  return {
    live: routes.filter((r) => r.status === "live"),
    soon: routes.filter((r) => r.status === "soon"),
    info: routes.filter((r) => r.status === "info"),
  };
}

/**
 * Island photos. Only a real photo of that island — `null` = no photo yet → neutral gradient.
 * Never borrow another island's photo (a guest would see the wrong place).
 */
export const ISLAND_PHOTOS: Record<RouteId, string | null> = {
  lipe: "/images/dest-koh-lipe.jpg",
  chang: null,
  phangan: null,
  tao: "/images/dest-koh-tao.jpg",
  kood: "/images/dest-koh-kood.jpg",
  mak: null,
  phiphi: "/images/dest-phi-phi.jpg",
  yaonoi: null,
};

/** Which island each `/images/dest-*.jpg` file actually shows (Koh Lanta is not a route). */
export const PHOTO_ISLAND: Record<string, RouteId | "lanta"> = {
  "/images/dest-koh-lipe.jpg": "lipe",
  "/images/dest-koh-tao.jpg": "tao",
  "/images/dest-koh-kood.jpg": "kood",
  "/images/dest-phi-phi.jpg": "phiphi",
  "/images/dest-koh-lanta.jpg": "lanta",
};
