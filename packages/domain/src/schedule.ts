/**
 * Public timetable: morning flights into HDY, return flights and the Pak Bara speedboat slots.
 * No prices or costs here — safe to import from client components (S-8).
 */
import type { BoatOperator, Flight } from "./types";

/**
 * Morning & midday flights into HDY (Nov–Dec high-season schedule, v8.0).
 * 5 flights land ≤ 09:15 (survive a 60-min delay for the 13:30 last guaranteed boat).
 * Times change by season: ops must re-check against the airlines before each season (V-12).
 */
export const FLIGHTS: Flight[] = [
  { code: "FD3100", airline: "AirAsia", from: "DMK", depart: "06:10", arrive: "07:35" },
  { code: "FD3102", airline: "AirAsia", from: "DMK", depart: "06:40", arrive: "08:05" },
  { code: "SL702", airline: "Thai Lion Air", from: "DMK", depart: "07:00", arrive: "08:25" },
  { code: "VZ320", airline: "Thai VietJet", from: "BKK", depart: "07:15", arrive: "08:40" },
  { code: "TG263", airline: "Thai Airways", from: "BKK", depart: "07:40", arrive: "09:05" },
  { code: "DD500", airline: "Nok Air", from: "DMK", depart: "08:20", arrive: "09:45" },
  { code: "SL704", airline: "Thai Lion Air", from: "DMK", depart: "09:50", arrive: "11:15" },
  { code: "TG261", airline: "Thai Airways", from: "BKK", depart: "10:40", arrive: "12:05" },
  { code: "FD3106", airline: "AirAsia", from: "DMK", depart: "12:30", arrive: "13:55" },
  { code: "VZ322", airline: "Thai VietJet", from: "BKK", depart: "12:45", arrive: "14:10" },
  { code: "SL786", airline: "Thai Lion Air", from: "DMK", depart: "13:15", arrive: "14:40" },
  { code: "DD502", airline: "Nok Air", from: "DMK", depart: "13:40", arrive: "15:05" },
  { code: "FD3110", airline: "AirAsia", from: "DMK", depart: "14:00", arrive: "15:25" },
];

/**
 * Return flights out of HDY that satisfy the Master Edition v8.0 Inbound Cutoff:
 * 09:30 boat → ≥ 15:30 · 11:30 boat → ≥ 17:30 · 13:30 boat → ≥ 19:30.
 */
export const RETURN_FLIGHTS: { code: string; airline: string; departHdy: string; recommendedBoat: string }[] = [
  { code: "SL709", airline: "Thai Lion Air", departHdy: "15:45", recommendedBoat: "09:30" },
  { code: "VZ325", airline: "Thai VietJet", departHdy: "16:40", recommendedBoat: "09:30" },
  { code: "DD507", airline: "Nok Air", departHdy: "18:05", recommendedBoat: "11:30" },
  { code: "TG266", airline: "Thai Airways", departHdy: "19:30", recommendedBoat: "13:30" },
  { code: "FD3115", airline: "AirAsia", departHdy: "20:55", recommendedBoat: "13:30" },
];

/** Speedboats leaving Koh Lipe for Pak Bara that SEATOO's return van meets (B-2). */
export const RETURN_BOATS = ["09:30", "11:30", "13:30"] as const;
export type ReturnBoat = (typeof RETURN_BOATS)[number];

export function isReturnBoat(v: unknown): v is ReturnBoat {
  return typeof v === "string" && (RETURN_BOATS as readonly string[]).includes(v);
}

/**
 * Return flights out of HDY that a guest on this boat can make: every flight whose recommended
 * boat is this one or a later one (an earlier boat always works).
 */
export function returnFlightsFor(boat: string) {
  return RETURN_FLIGHTS.filter((f) => f.recommendedBoat >= boat);
}

export const OPERATORS: BoatOperator[] = [
  {
    id: "andaman-express",
    name: "Andaman Express",
    vessel: { th: "สปีดโบ๊ท 3 เครื่องยนต์ 45 ที่นั่ง", en: "Triple-engine speedboat · 45 seats" },
    capacity: 45,
  },
  {
    id: "satun-sea-line",
    name: "Satun Sea Line",
    vessel: { th: "สปีดโบ๊ทปรับอากาศ 38 ที่นั่ง", en: "Air-conditioned speedboat · 38 seats" },
    capacity: 38,
  },
];

export const BOAT_SLOTS: { time: string; operatorId: string }[] = [
  { time: "09:30", operatorId: "andaman-express" },
  { time: "11:30", operatorId: "satun-sea-line" },
  { time: "11:30", operatorId: "andaman-express" },
  { time: "13:30", operatorId: "andaman-express" },
  { time: "15:30", operatorId: "satun-sea-line" },
];

/**
 * Airlines' own booking sites (V-12). SEATOO does not sell air tickets (plan v8 §3.4):
 * guests book the flight with the airline, then come back with the flight number.
 */
export const AIRLINE_SITES: Record<string, string> = {
  AirAsia: "https://www.airasia.com",
  "Thai VietJet": "https://www.vietjetair.com",
  "Nok Air": "https://www.nokair.com",
  "Thai Lion Air": "https://www.lionairthai.com",
  "Thai Airways": "https://www.thaiairways.com",
};

export function airlineSite(airline: string): string | null {
  return AIRLINE_SITES[airline] ?? null;
}
