/**
 * Display helpers for the V-12 flight suggestions and the V-8 sea widget.
 * No rules here: eligibility, seats and sea levels come from `/api/v1`; words from `@seatoo/design-tokens`.
 */
import { label } from "@seatoo/design-tokens";
import type { Lang, LText } from "@seatoo/domain/types";
import type { EligibilityList, EligibleFlight, SeaReport } from "./concierge-api";

/** Flights the API says land in time for the boat, earliest arrival first. */
export function flightsThatMakeTheBoat(list: Pick<EligibilityList, "flights">): EligibleFlight[] {
  return list.flights.filter((f) => f.eligibility.eligible).sort((a, b) => a.flight.arrive.localeCompare(b.flight.arrive));
}

/** A flight can be picked only while SEATOO still has seats on it for the date. */
export function canPick(f: Pick<EligibleFlight, "seatsLeft">): boolean {
  return f.seatsLeft > 0;
}

/** "3 seats left" / "เหลือ 3 ที่", or "Full" / "เต็มแล้ว" at 0. */
export function seatsText(seatsLeft: number, lang: Lang): string {
  return seatsLeft > 0 ? label("flight.seats_left", lang).replace("{n}", String(seatsLeft)) : label("flight.full", lang);
}

/** V-8: the sea widget is guidance only. */
export const SEA_DISCLAIMER: LText = {
  th: "ข้อมูลประกอบเท่านั้น เรือออกหรือไม่ ผู้ให้บริการเรือเป็นคนตัดสิน",
  en: "For guidance only — boat operators decide whether boats run",
};

/** Days to show in the forecast row; empty when the source is down (then only the season shows). */
export function forecastDays(report: Pick<SeaReport, "days"> | null): SeaReport["days"] {
  return report?.days ?? [];
}

/** Short weekday + day of month for a `YYYY-MM-DD` date, in the guest's language (Bangkok calendar). */
export function shortDay(date: string, lang: Lang): string {
  const d = new Date(`${date}T12:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return date;
  return d.toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { weekday: "short", day: "numeric", timeZone: "Asia/Bangkok" });
}
