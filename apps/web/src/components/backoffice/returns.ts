import { label, type Lang } from "@seatoo/design-tokens";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { RETURN_BOATS, returnFlightsFor } from "@seatoo/domain/schedule";
import { callApi, type ApiResult } from "@/components/backoffice/views/api";

/**
 * P-18 · "Going back" list for SEATOO Hosts: guests returning Koh Lipe → Pak Bara on a day.
 * Data and rules come from GET /api/v1/ops/returns and POST /api/v1/ops/bookings/:code/return-boat;
 * this module only turns what the server returns into what the Host sees.
 */

export type ReturnState = "unchosen" | "unconfirmed" | "confirmed";

export type ReturnBookingPick = Pick<ConciergeBooking, "returnBoat" | "returnConfirmed" | "returnReminder">;

export interface ReturnRowState {
  boat: string | null;
  state: ReturnState;
  /** Who confirmed the boat with the guest (only when `state === "confirmed"`). */
  confirmedBy: string | null;
  /** The day-before WhatsApp didn't go out — the Host must call the guest. */
  reminderFailed: boolean;
}

export function returnRowState(b: ReturnBookingPick): ReturnRowState {
  const boat = b.returnBoat || null;
  const state: ReturnState = !boat ? "unchosen" : b.returnConfirmed ? "confirmed" : "unconfirmed";
  return {
    boat,
    state,
    confirmedBy: state === "confirmed" ? (b.returnConfirmed?.by ?? null) : null,
    reminderFailed: b.returnReminder?.sent === false,
  };
}

/** Status word from design tokens (`return.unchosen` / `return.unconfirmed` / `return.confirmed`). */
export const returnStateLabel = (s: ReturnState, lang: Lang) => label(`return.${s}`, lang);
export const reminderFailedLabel = (lang: Lang) => label("return.reminder_failed", lang);

export interface ReturnsSummary {
  bookings: number;
  pax: number;
  unchosen: number;
  unconfirmed: number;
}

/** One line for the section header, e.g. "3 bookings · 7 guests · 1 no boat yet · 2 not confirmed". */
export function returnsSummaryText(s: ReturnsSummary, lang: Lang): string {
  const th = lang === "th";
  return [
    th ? `${s.bookings} การจอง` : `${s.bookings} ${s.bookings === 1 ? "booking" : "bookings"}`,
    th ? `${s.pax} ท่าน` : `${s.pax} pax`,
    th ? `ยังไม่เลือกรอบ ${s.unchosen}` : `${s.unchosen} no boat yet`,
    th ? `รอยืนยัน ${s.unconfirmed}` : `${s.unconfirmed} not confirmed`,
  ].join(" · ");
}

/** Bangkok calendar date (YYYY-MM-DD) `offsetDays` from `now` — tomorrow is `bangkokDate(1)`. */
export function bangkokDate(offsetDays = 0, now = new Date()): string {
  const today = now.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** wa.me link for a Thai or international phone ("081-234-5678" → 66812345678). Null if no usable number. */
export function whatsappHref(phone: string | undefined | null): string | null {
  if (!phone) return null;
  let digits = phone.replace(/\D/g, "");
  if (!phone.trim().startsWith("+") && digits.startsWith("0")) digits = `66${digits.slice(1)}`;
  return digits.length >= 9 ? `https://wa.me/${digits}` : null;
}

/** The return boats a Host can pick, with the HDY flights each one makes (from the public timetable). */
export function returnBoatOptions() {
  return RETURN_BOATS.map((boat) => ({ boat, flights: returnFlightsFor(boat).map((f) => f.code) }));
}

export interface ReturnsResponse {
  date: string;
  bookings: ConciergeBooking[];
  summary: ReturnsSummary;
}

export const fetchReturns = (date: string): Promise<ApiResult<ReturnsResponse>> =>
  callApi<ReturnsResponse>(`/api/v1/ops/returns?date=${encodeURIComponent(date)}`);

export const postReturnBoat = (code: string, returnBoat: string): Promise<ApiResult<{ booking: ConciergeBooking }>> =>
  callApi<{ booking: ConciergeBooking }>(`/api/v1/ops/bookings/${encodeURIComponent(code)}/return-boat`, {
    method: "POST",
    body: { returnBoat },
  });

/** Replace one booking after a confirm and recount the summary the same way the server does. */
export function applyConfirmed(data: ReturnsResponse, booking: ConciergeBooking): ReturnsResponse {
  const bookings = data.bookings.map((b) => (b.code === booking.code ? booking : b));
  return {
    ...data,
    bookings,
    summary: {
      bookings: bookings.length,
      pax: bookings.reduce((s, b) => s + b.quote.pax, 0),
      unchosen: bookings.filter((b) => !b.returnBoat).length,
      unconfirmed: bookings.filter((b) => b.returnBoat && !b.returnConfirmed).length,
    },
  };
}
