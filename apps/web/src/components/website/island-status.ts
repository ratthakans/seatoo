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

/**
 * R-10: photos in /public/images that are byte-identical copies of another file (checked by md5 in
 * island-status.test.tsx). The `stay-*` copy is NOT a photo of that resort, so stay cards show no photo instead.
 * (stay-akira = dest-koh-kood, stay-castaway = dest-koh-lanta, stay-mali = dest-koh-lipe.)
 */
export const BORROWED_STAY_PHOTOS: ReadonlySet<string> = new Set([
  "/images/stay-akira.jpg",
  "/images/stay-castaway.jpg",
  "/images/stay-mali.jpg",
]);

/** Photos that show somewhere other than Koh Lipe (other islands, or a copy of one). */
const NOT_LIPE_PHOTOS: ReadonlySet<string> = new Set([
  ...Object.entries(PHOTO_ISLAND)
    .filter(([, island]) => island !== "lipe")
    .map(([src]) => src),
  "/images/stay-akira.jpg",
  "/images/stay-castaway.jpg",
]);

/** A Koh Lipe photo for Koh Lipe content: another island's photo falls back to the Koh Lipe hero (R-10). */
export function lipePhoto(src: string, fallback = "/images/hero-lipe.jpg"): string {
  return NOT_LIPE_PHOTOS.has(src) ? fallback : src;
}

/** The photo a stay card may show: `null` when the file is borrowed from another place (R-10). */
export function stayPhoto(src: string): string | null {
  return BORROWED_STAY_PHOTOS.has(src) ? null : src;
}

/**
 * The photo a catalog card / item page may show for `src` (R-10): a stay never shows a borrowed copy
 * (`null` → no photo), and Koh Lipe items never show another island.
 */
export function catalogPhoto(item: { routeId: RouteId; kind: string }, src: string): string | null {
  if (item.kind === "stay" && BORROWED_STAY_PHOTOS.has(src)) return null;
  return item.routeId === "lipe" ? lipePhoto(src) : src;
}
