import { CHECK_IN_POINTS, type CheckInPoint } from "@seatoo/domain/concierge";

/**
 * Host view check-in rules for the screen (owner 2026-12-09). The server still decides whether a
 * check-in is allowed; these only decide which buttons a role sees and which ones ask first.
 */

/** Pier Host sees pier + beach. Airport check-in is admin only (no SEATOO staff at the airport). */
export function visibleCheckInPoints(role: string | undefined): CheckInPoint[] {
  return CHECK_IN_POINTS.filter((p) => p !== "airport" || role === "admin");
}

/** Beach check-in marks the booking completed, so it asks for confirmation first. */
export const needsConfirm = (point: CheckInPoint) => point === "beach";

export function beachConfirmText(
  b: { code: string; contact: { name: string }; quote: { pax: number } },
  t: (th: string, en: string) => string,
): string {
  return t(
    `เช็กอินหน้าหาด ${b.code} · ${b.contact.name} (${b.quote.pax} ท่าน)? ขั้นนี้ปิดการจองว่าเดินทางครบแล้ว`,
    `Beach check-in for ${b.code} · ${b.contact.name} (${b.quote.pax} pax)? This marks the trip as completed.`,
  );
}
