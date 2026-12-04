import { describe, expect, it } from "vitest";
import { label } from "@seatoo/design-tokens";
import type { EligibilityList } from "./concierge-api";
import { SEA_DISCLAIMER, canPick, flightsThatMakeTheBoat, forecastDays, seatsText, shortDay } from "./trip-info";

const flight = (code: string, arrive: string, eligible: boolean, seatsLeft: number): EligibilityList["flights"][number] => ({
  flight: { code, airline: "AirAsia", from: "DMK", depart: "06:00", arrive },
  eligibility: { flightCode: code, scheduledArrival: arrive, eligible, latestCutoff: "11:15", ...(eligible ? { boat: "13:30" } : {}) },
  airlineUrl: "https://www.airasia.com",
  seatsLeft,
});

describe("flightsThatMakeTheBoat (V-12)", () => {
  it("keeps only flights the API marks eligible, earliest arrival first", () => {
    const list = { flights: [flight("TG261", "12:05", false, 8), flight("DD500", "09:45", true, 8), flight("FD3102", "08:05", true, 0)] };
    expect(flightsThatMakeTheBoat(list).map((f) => f.flight.code)).toEqual(["FD3102", "DD500"]);
  });

  it("a full flight is listed but cannot be picked", () => {
    expect(canPick({ seatsLeft: 0 })).toBe(false);
    expect(canPick({ seatsLeft: 1 })).toBe(true);
  });
});

describe("seatsText", () => {
  it("fills {n} in the design-token words", () => {
    expect(seatsText(3, "en")).toBe(label("flight.seats_left", "en").replace("{n}", "3"));
    expect(seatsText(3, "th")).toBe(label("flight.seats_left", "th").replace("{n}", "3"));
    expect(seatsText(3, "en")).not.toContain("{n}");
  });

  it("says full at 0", () => {
    expect(seatsText(0, "en")).toBe(label("flight.full", "en"));
    expect(seatsText(0, "th")).toBe(label("flight.full", "th"));
  });
});

describe("sea widget helpers (V-8)", () => {
  it("has the guidance-only disclaimer in both languages", () => {
    expect(SEA_DISCLAIMER.th).toContain("ผู้ให้บริการเรือเป็นคนตัดสิน");
    expect(SEA_DISCLAIMER.en).toContain("boat operators decide");
  });

  it("no forecast days when the source is down or the report is missing", () => {
    expect(forecastDays({ days: [] })).toEqual([]);
    expect(forecastDays(null)).toEqual([]);
  });

  it("formats a short day in each language", () => {
    expect(shortDay("2026-12-04", "en")).toMatch(/Fri.*4|4.*Fri/);
    expect(shortDay("2026-12-04", "th")).toContain("4");
    expect(shortDay("not-a-date", "en")).toBe("not-a-date");
  });
});
