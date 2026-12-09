/**
 * PDPA retention (owner decision 2026-12-09, docs/legal/DRAFT-terms-privacy-2026-12-09.md §6):
 * full ID / passport numbers are only needed for the Marine Department manifest, so they are
 * masked (last 4 kept, for support look-ups) ID_RETENTION_DAYS after the last travel day.
 * Booking and payment records stay (accounting, 5 years). Safe to run again.
 */
import { addDays } from "@seatoo/domain/clock";
import type { PassengerManifestEntry } from "@seatoo/domain/types";
import { mutateDb, nowIso, today } from "./db";
import { maskId } from "./redact";

export const ID_RETENTION_DAYS = 90;

const masked = (p: PassengerManifestEntry) => ({ ...p, idNumber: p.idNumber ? maskId(p.idNumber) : p.idNumber });

/** Latest of the given YYYY-MM-DD dates (ignores empty). */
function lastDay(...dates: Array<string | undefined>) {
  return (
    dates
      .filter((d): d is string => !!d)
      .sort()
      .at(-1) ?? ""
  );
}

export async function purgeOldIds(day = today()) {
  const cutoff = addDays(day, -ID_RETENTION_DAYS); // trips that ended on or before this day
  let bookings = 0;
  let orders = 0;
  await mutateDb((db) => {
    for (const b of db.bookings) {
      if (b.idsPurgedAt) continue;
      const end = lastDay(b.date, b.returnDate, b.createdAt.slice(0, 10));
      if (!end || end > cutoff) continue;
      b.passengers = b.passengers.map(masked);
      b.idsPurgedAt = nowIso();
      bookings++;
    }
    for (const o of db.orders ?? []) {
      if (o.idsPurgedAt) continue;
      const end = lastDay(o.createdAt.slice(0, 10), ...o.items.map((i) => (i as { date?: string }).date));
      if (!end || end > cutoff) continue;
      o.passengers = o.passengers.map(masked);
      o.idsPurgedAt = nowIso();
      orders++;
    }
    return db;
  });
  return { cutoff, bookings, orders };
}
