/**
 * D-5 · The SEATOO mark — the one logo (manta ray + sun + Andaman wave, the "F3-2 Editorial" pick).
 * React draws it with <SeatooMark> (brand-logo.tsx); `markSvg()` gives the same drawing as an SVG file
 * for public/brand/ (favicon, partners, print). A test keeps the files in step with this module.
 */
export type MarkSurface = "light" | "dark" | "bare";

export const MARK_PATHS = {
  manta:
    "M 56.5 23.5 C 58.2 20.6, 61.5 19.8, 61.8 21.6 C 61.9 23.6, 60.4 25.4, 62.6 27.6 C 64.8 29.8, 66.8 28.4, 68.7 28.6 C 70.5 28.8, 69.8 32.1, 66.9 33.8 C 72.5 45.2, 76.2 59.5, 71.2 74.5 C 62.4 64.2, 51.8 57.6, 40.8 59.2 C 33.4 66.4, 24.8 73.6, 13.5 79.8 C 21.6 71.2, 28.8 63.2, 34.4 54.4 C 33.2 42.6, 26.2 31.8, 14.2 24.4 C 29.6 19.2, 44.8 21.8, 56.5 23.5 Z",
  glint: "M 41.5 57.5 C 50.2 53.2, 58.2 46.2, 63.8 37.8 C 59.4 47.6, 51.5 55.2, 41.5 57.5 Z",
  wave: "M 18 85.2 C 31 79.4, 44 79.8, 57 83.8 C 67.5 87, 77 85.8, 86 80.5 C 77.5 88.2, 66.5 90.2, 55.2 86.6 C 43 82.6, 31 82.2, 18 85.2 Z",
  wave2:
    "M 34 91.2 C 44.5 88.4, 54.5 89.2, 64.5 91.8 C 71.5 93.6, 78 92.6, 83.5 89.6 C 77.5 94.4, 70.2 95.6, 62.8 93.4 C 53.5 90.8, 44 90.2, 34 91.2 Z",
} as const;

/** Logo artwork colours (the mark keeps its own palette; text next to it uses the navy token). */
export const MARK_COLORS = {
  sunFrom: "#F6BD60",
  sunTo: "#E76F51",
  mantaFrom: "#0A2E5C",
  mantaTo: "#165788",
  bgFrom: "#092140",
  bgTo: "#154A78",
  paper: "#FBF9F5",
  paperEdge: "#E7E0D3",
  glintDark: "#12416C",
  wave: "#2EC4B6",
} as const;

/** The mark as a standalone SVG document (ids prefixed so several can sit on one page). */
export function markSvg(surface: MarkSurface = "light", id = "seatoo"): string {
  const c = MARK_COLORS;
  const dark = surface === "dark";
  const bg =
    surface === "bare"
      ? ""
      : dark
        ? `<rect width="100" height="100" rx="24" fill="url(#${id}-bg)"/>`
        : `<rect width="100" height="100" rx="24" fill="${c.paper}" stroke="${c.paperEdge}" stroke-width="1.6"/>`;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" fill="none" role="img" aria-label="SEATOO">`,
    `<defs>`,
    `<linearGradient id="${id}-sun" x1="52" y1="12" x2="80" y2="42" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c.sunFrom}"/><stop offset="1" stop-color="${c.sunTo}"/></linearGradient>`,
    `<linearGradient id="${id}-manta" x1="14" y1="20" x2="74" y2="76" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c.mantaFrom}"/><stop offset="1" stop-color="${c.mantaTo}"/></linearGradient>`,
    `<linearGradient id="${id}-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="${c.bgFrom}"/><stop offset="1" stop-color="${c.bgTo}"/></linearGradient>`,
    `</defs>`,
    bg,
    `<circle cx="67" cy="27" r="15" fill="url(#${id}-sun)"/>`,
    `<path d="${MARK_PATHS.manta}" fill="${dark ? c.paper : `url(#${id}-manta)`}"/>`,
    `<path d="${MARK_PATHS.glint}" fill="${dark ? c.glintDark : c.paper}" fill-opacity="0.88"/>`,
    `<path d="${MARK_PATHS.wave}" fill="${c.wave}"/>`,
    `<path d="${MARK_PATHS.wave2}" fill="${c.wave}" fill-opacity="0.55"/>`,
    `</svg>`,
  ]
    .filter(Boolean)
    .join("\n");
}

/** Files in apps/web/public/brand/ generated from this module. */
export const MARK_FILES: Record<string, MarkSurface> = {
  "seatoo-mark.svg": "light",
  "seatoo-mark-dark.svg": "dark",
  "seatoo-mark-bare.svg": "bare",
};
