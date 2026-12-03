/**
 * Return-boat choice (B-2): the guest picks which Koh Lipe → Pak Bara boat they take home, so the
 * driver can plan the van back to HDY. The boats and which flights each one makes come from
 * `@seatoo/domain/schedule`; this file only turns them into words for the tiles.
 */
import { RETURN_BOATS, isReturnBoat, returnFlightsFor, type ReturnBoat } from "@seatoo/domain/schedule";
import { addDays } from "@seatoo/domain/clock";
import type { Lang } from "@seatoo/domain/types";

export { RETURN_BOATS, isReturnBoat, type ReturnBoat };

/** Return flights out of HDY a guest on this boat can make, earliest first. */
export function flightsForBoat(boat: string) {
  return [...returnFlightsFor(boat)].sort((a, b) => a.departHdy.localeCompare(b.departHdy));
}

/** Earliest HDY departure a guest on this boat can make, or null when none fits. */
export function earliestFlight(boat: string): string | null {
  return flightsForBoat(boat)[0]?.departHdy ?? null;
}

/** Short hint under a boat tile: "Fits flights from HDY at 16:40 or later". */
export function returnBoatHint(boat: string, lang: Lang): string {
  const at = earliestFlight(boat);
  if (!at) return lang === "th" ? "ไม่มีเที่ยวบินขากลับที่ทัน" : "No return flight fits this boat";
  return lang === "th" ? `ทันเที่ยวบินออกจากหาดใหญ่ ${at} เป็นต้นไป` : `Fits flights from HDY at ${at} or later`;
}

/** Flight codes that fit this boat, e.g. "VZ325 · DD507 · TG266 · FD3115". */
export function returnBoatFlightCodes(boat: string): string {
  return flightsForBoat(boat)
    .map((f) => f.code)
    .join(" · ");
}

/**
 * Whether the ticket page offers to pick or change the return boat. Display only — the API
 * (`PUT /api/v1/bookings/{code}/return-boat`) makes the real decision and answers `booking_closed`.
 * `completed` = the Host checked the guest in on Koh Lipe; the trip home is still ahead (P-18).
 */
export function canChooseReturnBoat(b: { status: string; returnDate: string }, today: string): boolean {
  return (b.status === "pending_payment" || b.status === "confirmed" || b.status === "completed") && b.returnDate >= today;
}

/**
 * A paid guest going home today or tomorrow with no boat chosen yet (P-18). The ticket shows the
 * return-boat card first so guests landing from the day-before WhatsApp see it straight away.
 */
export function returnBoatNeededSoon(b: { status: string; returnDate: string; returnBoat?: string | null }, today: string): boolean {
  if (b.returnBoat) return false;
  if (b.status !== "confirmed" && b.status !== "completed") return false;
  return canChooseReturnBoat(b, today) && b.returnDate <= addDays(today, 1);
}
