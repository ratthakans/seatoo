/**
 * Sea conditions around Koh Lipe (V-8). Pure rules — the forecast itself is fetched server-side
 * (`@seatoo/server/sea`). Labels and colours come from design-tokens: `sea.<level>`, `season.<season>`.
 *
 * This is guidance only. Whether a boat sails is decided by the boat operator and the harbour office;
 * the UI must say so and never promise a sailing.
 */

export type SeaLevel = "calm" | "moderate" | "rough";
export type Season = "high" | "shoulder" | "monsoon";

/** Koh Lipe, open water just south of Pattaya beach. */
export const LIPE_COORDS = { latitude: 6.48, longitude: 99.3 } as const;

/** Max significant wave height (metres) → level. Speedboats on this route start to cancel around 2 m+. */
export const SEA_THRESHOLDS = { moderate: 1.0, rough: 2.0 } as const;

export function seaLevel(waveHeightMaxM: number): SeaLevel {
  if (waveHeightMaxM >= SEA_THRESHOLDS.rough) return "rough";
  if (waveHeightMaxM >= SEA_THRESHOLDS.moderate) return "moderate";
  return "calm";
}

/**
 * Southern Andaman season by month (1–12): Nov–Apr high, May & Oct shoulder, Jun–Sep monsoon
 * (fewer boats; some park areas may close).
 */
export function seasonOf(month: number): Season {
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
  /** Season for today's date (Asia/Bangkok). */
  season: Season;
  /** Today + next 2 days; empty when the forecast could not be fetched. */
  days: SeaDay[];
  source: "open-meteo";
  updatedAt: string;
}
