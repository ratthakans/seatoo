/**
 * Sea forecast per island route (V-8, I-1) from the Open-Meteo Marine API (free, no key).
 * Cached for 30 minutes. Any failure → `days: []` (the UI then shows `sea.unavailable`), never an error.
 */
import { DEFAULT_ROUTE, routeById, type IslandRoute } from "@seatoo/domain/routes";
import { seaLevel, seasonOf, type SeaDay, type SeaReport } from "@seatoo/domain/sea";
import { today } from "./db";

const TTL_MS = 30 * 60 * 1000;
const cache = new Map<string, { at: number; report: SeaReport }>();

const lipe = () => routeById(DEFAULT_ROUTE)!;

export function marineUrl(route: IslandRoute = lipe()) {
  const q = new URLSearchParams({
    latitude: String(route.seaCoords.latitude),
    longitude: String(route.seaCoords.longitude),
    daily: "wave_height_max",
    timezone: "Asia/Bangkok",
    forecast_days: "3",
  });
  return `https://marine-api.open-meteo.com/v1/marine?${q}`;
}

export function parseMarine(data: unknown): SeaDay[] {
  const daily = (data as { daily?: { time?: unknown; wave_height_max?: unknown } })?.daily;
  const time = Array.isArray(daily?.time) ? daily.time : [];
  const wave = Array.isArray(daily?.wave_height_max) ? daily.wave_height_max : [];
  const days: SeaDay[] = [];
  time.forEach((d, i) => {
    const h = wave[i];
    if (typeof d === "string" && typeof h === "number" && Number.isFinite(h)) {
      const m = Math.round(h * 10) / 10;
      days.push({ date: d, waveHeightMaxM: m, level: seaLevel(m) });
    }
  });
  return days;
}

export async function seaReport(fetchImpl: typeof fetch = fetch, now = Date.now(), route: IslandRoute = lipe()): Promise<SeaReport> {
  const hit = cache.get(route.id);
  if (hit && now - hit.at < TTL_MS) return hit.report;
  const date = today();
  let days: SeaDay[] = [];
  try {
    const res = await fetchImpl(marineUrl(route), { signal: AbortSignal.timeout(5000) });
    if (res.ok) days = parseMarine(await res.json());
  } catch {
    days = [];
  }
  const report: SeaReport = {
    route: route.id,
    season: seasonOf(Number(date.slice(5, 7)), route.region),
    days,
    source: "open-meteo",
    updatedAt: new Date(now).toISOString(),
  };
  if (days.length) cache.set(route.id, { at: now, report });
  return report;
}

/** Tests only. */
export function _resetSeaCache() {
  cache.clear();
}
