/**
 * Sea conditions around Koh Lipe (V-8). Pure rules — the forecast itself is fetched server-side
 * (`@seatoo/server/sea`). Labels and colours come from design-tokens: `sea.<level>`, `season.<season>`.
 *
 * This is guidance only. Whether a boat sails is decided by the boat operator and the harbour office;
 * the UI must say so and never promise a sailing.
 */

export type SeaLevel = "calm" | "moderate" | "rough";
export type Season = "high" | "shoulder" | "monsoon";

/** Koh Lipe, open water just south of Pattaya beach. Other islands: `seaCoords` in ./routes. */
export const LIPE_COORDS = { latitude: 6.48, longitude: 99.3 } as const;

/** Max significant wave height (metres) → level. Speedboats on this route start to cancel around 2 m+. */
export const SEA_THRESHOLDS = { moderate: 1.0, rough: 2.0 } as const;

export function seaLevel(waveHeightMaxM: number): SeaLevel {
  if (waveHeightMaxM >= SEA_THRESHOLDS.rough) return "rough";
  if (waveHeightMaxM >= SEA_THRESHOLDS.moderate) return "moderate";
  return "calm";
}

/**
 * Season by month (1–12) and sea (I-1).
 * Andaman and the east coast (Trat): Nov–Apr high, May & Oct shoulder, Jun–Sep monsoon (fewer boats;
 * some park areas may close). Gulf of Thailand (Tao, Phangan): the north-east monsoon — Nov–Dec rough,
 * Oct & Jan shoulder, the rest high.
 */
export function seasonOf(month: number, region: "andaman" | "gulf" | "east" = "andaman"): Season {
  if (region === "gulf") {
    if (month === 11 || month === 12) return "monsoon";
    if (month === 10 || month === 1) return "shoulder";
    return "high";
  }
  if (month >= 6 && month <= 9) return "monsoon";
  if (month === 5 || month === 10) return "shoulder";
  return "high";
}

export interface SeaDay {
  date: string;
  waveHeightMaxM: number;
  level: SeaLevel;
}

export interface SeaReport {
  /** Island route this forecast is for (I-1). */
  route: string;
  /** Season for today's date (Asia/Bangkok). */
  season: Season;
  /** Today + next 2 days; empty when the forecast could not be fetched. */
  days: SeaDay[];
  source: "open-meteo";
  updatedAt: string;
}
