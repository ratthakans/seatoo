import { FLIGHTS, RETURN_FLIGHTS } from "@seatoo/domain/catalog";
import type { AirportScheduleResponse, GatewayAirport, GatewayAirportCode, LiveFlightItem } from "@seatoo/domain/flights";
import { GATEWAY_AIRPORTS } from "@seatoo/domain/flights";
export * from "@seatoo/domain/flights";


interface RawTime {
  local?: string;
  utc?: string;
}
interface RawMovement {
  airport?: { iata?: string; name?: string };
  scheduledTime?: RawTime;
  revisedTime?: RawTime;
  gate?: string;
  terminal?: string;
  quality?: string[];
}
interface RawFlight {
  number?: string;
  status?: string;
  airline?: { name?: string; iata?: string };
  aircraft?: { model?: string };
  departure?: RawMovement;
  arrival?: RawMovement;
}

function extractHHMM(localStr?: string): string {
  if (!localStr) return "--:--";
  const match = localStr.match(/(\d{2}:\d{2})/);
  return match ? match[1] : "--:--";
}

function extractDate(localStr?: string): string {
  if (!localStr) return new Date().toISOString().slice(0, 10);
  const match = localStr.match(/(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : new Date().toISOString().slice(0, 10);
}

function calcDelayMinutes(sched?: string, rev?: string): number {
  if (!sched || !rev) return 0;
  const s = new Date(sched.replace(" ", "T")).getTime();
  const r = new Date(rev.replace(" ", "T")).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(r)) return 0;
  return Math.max(0, Math.round((r - s) / 60000));
}

function normalizeFlight(raw: RawFlight, direction: "arrival" | "departure"): LiveFlightItem {
  const primary = direction === "arrival" ? raw.arrival : raw.departure;
  const counterpart = direction === "arrival" ? raw.departure : raw.arrival;
  const schedLocal = primary?.scheduledTime?.local;
  const revLocal = primary?.revisedTime?.local ?? schedLocal;
  const number = (raw.number ?? "").replace(/\s+/g, "");

  return {
    number,
    airline: raw.airline?.name ?? "Airline",
    airlineIata: raw.airline?.iata ?? number.slice(0, 2),
    direction,
    counterpartIata: counterpart?.airport?.iata ?? "---",
    counterpartCity: counterpart?.airport?.name ?? "",
    scheduledTime: extractHHMM(schedLocal),
    revisedTime: extractHHMM(revLocal),
    scheduledDate: extractDate(schedLocal),
    delayedMinutes: calcDelayMinutes(schedLocal, revLocal),
    status: raw.status ?? "Scheduled",
    gate: primary?.gate,
    terminal: primary?.terminal,
    aircraft: raw.aircraft?.model,
    isLive: Boolean(primary?.quality?.includes("Live")),
  };
}

// 15-minute server-side memory cache to protect RapidAPI quota
const CACHE = new Map<string, { expiresAt: number; payload: AirportScheduleResponse }>();
const TTL_MS = 15 * 60 * 1000;

function buildFallback(airport: GatewayAirport): AirportScheduleResponse {
  const todayStr = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const arrivals: LiveFlightItem[] = FLIGHTS.map((f) => ({
    number: f.code,
    airline: f.airline,
    airlineIata: f.code.slice(0, 2),
    direction: "arrival",
    counterpartIata: f.from,
    counterpartCity: "Bangkok",
    scheduledTime: f.arrive,
    revisedTime: f.arrive,
    scheduledDate: todayStr,
    delayedMinutes: 0,
    status: "Expected",
    isLive: false,
  }));
  const departures: LiveFlightItem[] = RETURN_FLIGHTS.map((f) => ({
    number: f.code,
    airline: f.airline,
    airlineIata: f.code.slice(0, 2),
    direction: "departure",
    counterpartIata: "DMK",
    counterpartCity: "Bangkok",
    scheduledTime: f.departHdy,
    revisedTime: f.departHdy,
    scheduledDate: todayStr,
    delayedMinutes: 0,
    status: "Scheduled",
    isLive: false,
  }));
  return {
    airport,
    source: "fallback",
    fetchedAt: new Date().toISOString(),
    arrivals,
    departures,
  };
}

export async function fetchAirportSchedule(
  codeRaw: string,
  forceRefresh = false
): Promise<AirportScheduleResponse> {
  const code = codeRaw.toUpperCase() as GatewayAirportCode;
  const airport = GATEWAY_AIRPORTS.find((a) => a.code === code) ?? GATEWAY_AIRPORTS[0];

  const cached = CACHE.get(airport.code);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return cached.payload;
  }

  const apiKey = process.env.AERODATABOX_RAPIDAPI_KEY;
  const apiHost = process.env.AERODATABOX_RAPIDAPI_HOST || "aerodatabox.p.rapidapi.com";
  if (!apiKey) {
    return buildFallback(airport);
  }

  try {
    const url = `https://${apiHost}/flights/airports/iata/${airport.code}?offsetMinutes=-120&durationMinutes=720&withLeg=true&direction=Both&withCancelled=false&withCodeshared=false&withCargo=false&withPrivate=false`;
    const res = await fetch(url, {
      headers: {
        "x-rapidapi-key": apiKey,
        "x-rapidapi-host": apiHost,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      return buildFallback(airport);
    }

    const json = (await res.json()) as { arrivals?: RawFlight[]; departures?: RawFlight[] };
    const arrivals = (json.arrivals ?? [])
      .map((f) => normalizeFlight(f, "arrival"))
      .filter((f) => f.number)
      .sort((a, b) => (a.scheduledTime < b.scheduledTime ? -1 : 1));

    const departures = (json.departures ?? [])
      .map((f) => normalizeFlight(f, "departure"))
      .filter((f) => f.number)
      .sort((a, b) => (a.scheduledTime < b.scheduledTime ? -1 : 1));

    const payload: AirportScheduleResponse = {
      airport,
      source: "aerodatabox-live",
      fetchedAt: new Date().toISOString(),
      arrivals,
      departures,
    };

    CACHE.set(airport.code, { expiresAt: Date.now() + TTL_MS, payload });
    return payload;
  } catch {
    return buildFallback(airport);
  }
}
