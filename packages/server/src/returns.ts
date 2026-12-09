/**
 * Return leg (P-18): Koh Lipe → Pak Bara → Hat Yai airport.
 *
 * - The day before, every guest travelling back gets one WhatsApp: their boat and that our van meets it,
 *   or — if they haven't picked a boat — a link to pick one (`sendReturnReminders`, daily cron).
 * - SEATOO Hosts see who is going back on a day and confirm the boat with the guest, or set it for a guest
 *   who told them in person / by phone (`returnsOn`, `confirmReturnBoat`).
 */
import { RETURN_LEG_STATUSES, type ConciergeBooking } from "@seatoo/domain/concierge";
import { addDays } from "@seatoo/domain/clock";
import { fmtDate } from "@seatoo/domain/format";
import { isReturnBoat } from "@seatoo/domain/schedule";
import { BookingError } from "./bookings";
import { guestBookingLink } from "./guest-access";
import { mutateDb, nowIso, readDb, today } from "./db";
import { sendWhatsAppTemplate } from "./messaging";

const onReturnLeg = (b: ConciergeBooking) => RETURN_LEG_STATUSES.includes(b.status);

/** Bookings going back on `date`, earliest boat first, not-yet-chosen last. */
export async function returnsOn(date: string): Promise<ConciergeBooking[]> {
  return (await readDb()).bookings
    .filter((b) => onReturnLeg(b) && b.returnDate === date)
    .sort((a, b) => (a.returnBoat ?? "99:99").localeCompare(b.returnBoat ?? "99:99") || a.code.localeCompare(b.code));
}

/** Host (or admin) confirms — or sets — the return boat after talking to the guest. */
export function confirmReturnBoat(bookingCode: string, returnBoat: unknown, by: string): Promise<ConciergeBooking> {
  if (!isReturnBoat(returnBoat)) return Promise.reject(new BookingError("invalid_return_boat"));
  return mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === String(bookingCode).toUpperCase());
    if (!b) throw new BookingError("not_found", 404);
    if (!onReturnLeg(b) || b.returnDate < today()) throw new BookingError("booking_closed", 409);
    b.returnBoat = returnBoat;
    b.returnConfirmed = { at: nowIso(), by };
    return b;
  });
}

export interface ReminderReport {
  date: string;
  sent: string[];
  notSent: string[];
}

/**
 * Day-before reminders for everyone returning tomorrow (Bangkok date). Each booking is claimed under
 * the write lock before sending, so overlapping cron runs never message a guest twice. A message that
 * can't be sent (WhatsApp not set up, bad number) is recorded as `sent: false` — the Host sees it and calls.
 */
export async function sendReturnReminders(appUrl: string, now = new Date()): Promise<ReminderReport> {
  const bangkokToday = now.toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
  const date = addDays(bangkokToday, 1);

  const claimed = await mutateDb((db) => {
    const due = db.bookings.filter((b) => onReturnLeg(b) && b.returnDate === date && !b.returnReminder);
    for (const b of due)
      b.returnReminder = { at: nowIso(), sent: false, template: b.returnBoat ? "return_pickup_24h" : "return_boat_choose" };
    return due.map((b) => ({ ...b }));
  });

  const results: { code: string; sent: boolean }[] = [];
  for (const b of claimed) {
    const to = b.contact.whatsapp || b.contact.phone;
    const lang = b.passengers.every((p) => p.nationality === "TH") ? "th" : "en";
    const day = fmtDate(b.returnDate, lang);
    const r = b.returnBoat
      ? await sendWhatsAppTemplate(to, "return_pickup_24h", [b.contact.name, day, b.returnBoat], lang)
      : await sendWhatsAppTemplate(to, "return_boat_choose", [b.contact.name, day, guestBookingLink(appUrl, b.code)], lang);
    results.push({ code: b.code, sent: r.sent });
  }

  if (results.some((r) => r.sent)) {
    await mutateDb((db) => {
      for (const r of results) {
        const b = db.bookings.find((x) => x.code === r.code);
        if (b?.returnReminder && r.sent) b.returnReminder.sent = true;
      }
    });
  }
  return { date, sent: results.filter((r) => r.sent).map((r) => r.code), notSent: results.filter((r) => !r.sent).map((r) => r.code) };
}
