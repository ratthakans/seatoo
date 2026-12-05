import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { label } from "@seatoo/design-tokens";
import type { Lang } from "@seatoo/domain/types";
import type { EligibilityList, SeaReport } from "./concierge-api";

const ctx = vi.hoisted(() => ({ lang: "th" as Lang }));
vi.mock("@/components/shared/providers", () => ({
  useT: () => ({
    lang: ctx.lang,
    t: (th: string, en: string) => (ctx.lang === "en" ? en : th),
    l: (x: { th: string; en: string }) => (ctx.lang === "en" ? x.en : x.th),
  }),
}));

const { BoatFlightPicker, ReturnFlightSuggestions } = await import("./flight-suggestions");
const { SeaWidget } = await import("./sea-widget");

const list: EligibilityList = {
  date: "2026-12-10",
  config: { checkinCloseBeforeBoatMin: 30, baggageMin: 20, vanMin: 120, delayBufferMin: 30, lastGuaranteedBoat: "13:30" },
  flights: [
    {
      flight: { code: "FD3102", airline: "AirAsia", from: "DMK", depart: "06:40", arrive: "08:05" },
      eligibility: { flightCode: "FD3102", scheduledArrival: "08:05", eligible: true, boat: "11:30", latestCutoff: "11:15" },
      airlineUrl: "https://www.airasia.com",
      seatsLeft: 5,
    },
    {
      flight: { code: "DD500", airline: "Nok Air", from: "DMK", depart: "08:20", arrive: "09:45" },
      eligibility: { flightCode: "DD500", scheduledArrival: "09:45", eligible: true, boat: "13:30", latestCutoff: "11:15" },
      airlineUrl: null,
      seatsLeft: 0,
    },
    {
      flight: { code: "FD3106", airline: "AirAsia", from: "DMK", depart: "12:30", arrive: "13:55" },
      eligibility: {
        flightCode: "FD3106",
        scheduledArrival: "13:55",
        eligible: false,
        reason: "lands_after_cutoff",
        latestCutoff: "11:15",
      },
      airlineUrl: "https://www.airasia.com",
      seatsLeft: 8,
    },
  ],
  returnFlights: [
    { code: "VZ325", airline: "Thai VietJet", departHdy: "16:40", recommendedBoat: "11:30", airlineUrl: "https://www.vietjetair.com" },
    { code: "XX1", airline: "Other", departHdy: "18:00", recommendedBoat: "13:30", airlineUrl: null },
  ],
};

const picker = (lang: Lang, selected?: string) => {
  ctx.lang = lang;
  return renderToStaticMarkup(<BoatFlightPicker list={list} date={list.date} selected={selected} onPick={() => {}} />);
};

describe("BoatFlightPicker (V-12)", () => {
  it("lists only flights that make the boat, with arrival and seats left", () => {
    const html = picker("en");
    expect(html).toContain('data-flight="FD3102"');
    expect(html).toContain('data-flight="DD500"');
    expect(html).not.toContain('data-flight="FD3106"');
    expect(html).toContain("08:05");
    expect(html).toContain(label("flight.seats_left", "en").replace("{n}", "5"));
  });

  it("a full flight shows the full word and its button is disabled", () => {
    const html = picker("th");
    const row = html.slice(html.indexOf('data-flight="DD500"'));
    expect(row).toContain(label("flight.full", "th"));
    expect(row).toMatch(/<button[^>]*disabled/);
  });

  it("links to the airline in a new tab only when there is a URL, and says we don't sell air tickets", () => {
    const html = picker("en");
    expect(html).toContain('href="https://www.airasia.com" target="_blank" rel="noopener"');
    expect(html).toContain(label("flight.book_with_airline", "en"));
    expect(html.match(/data-airline-link=/g)).toHaveLength(1);
    expect(html).toContain("doesn&#x27;t sell air tickets");
    expect(picker("th")).toContain("ไม่ได้ขายตั๋วเครื่องบิน");
  });

  it("marks the selected flight", () => {
    expect(picker("en", "FD3102")).toContain('aria-pressed="true"');
  });
});

describe("ReturnFlightSuggestions (V-12)", () => {
  it("shows return flights with the boat that makes them, and airline links where known", () => {
    ctx.lang = "en";
    const html = renderToStaticMarkup(<ReturnFlightSuggestions flights={list.returnFlights} returnDate="2026-12-13" />);
    expect(html).toContain("Flights home from Hat Yai on 2026-12-13");
    expect(html).toContain("16:40");
    expect(html).toContain("11:30 boat from Koh Lipe");
    expect(html.match(/data-airline-link=/g)).toHaveLength(1);
  });

  it("renders nothing without flights", () => {
    expect(renderToStaticMarkup(<ReturnFlightSuggestions flights={[]} />)).toBe("");
  });
});

describe("SeaWidget (V-8)", () => {
  const report: SeaReport = {
    route: "lipe",
    season: "high",
    days: [
      { date: "2026-12-04", waveHeightMaxM: 0.4, level: "calm" },
      { date: "2026-12-05", waveHeightMaxM: 1.2, level: "moderate" },
      { date: "2026-12-06", waveHeightMaxM: 2.1, level: "rough" },
    ],
    source: "open-meteo",
    updatedAt: "2026-12-04T00:00:00.000Z",
  };

  it("shows the season, each day's level and the disclaimer (TH)", () => {
    ctx.lang = "th";
    const html = renderToStaticMarkup(<SeaWidget initial={report} />);
    expect(html).toContain(label("season.high", "th"));
    for (const l of ["calm", "moderate", "rough"]) expect(html).toContain(label(`sea.${l}`, "th"));
    expect(html).toContain("ข้อมูลประกอบเท่านั้น เรือออกหรือไม่ ผู้ให้บริการเรือเป็นคนตัดสิน");
  });

  it("hides the forecast row when the source is down but keeps the season (EN)", () => {
    ctx.lang = "en";
    const html = renderToStaticMarkup(<SeaWidget initial={{ ...report, season: "monsoon", days: [] }} />);
    expect(html).toContain(label("season.monsoon", "en"));
    expect(html).not.toContain("data-sea-day");
    expect(html).toContain(label("sea.unavailable", "en"));
    expect(html).toContain("For guidance only — boat operators decide whether boats run");
  });
});
