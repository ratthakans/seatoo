import { findPartner } from "@seatoo/domain/catalog";
import type { User } from "@seatoo/domain/types";
import { readDb } from "@seatoo/server/db";

/*
 * Server-side data for the driver portal, which still reads the old `trips` model directly —
 * there is no /api/v1 for driver jobs yet. Every other view calls /api/v1 from the client.
 * `findPartner` (catalog) is only used here for the driver's name and vehicle.
 */

export function driverData(user: User) {
  const db = readDb();
  const partnerId = user.role === "driver" ? (user.partnerId ?? "drv-ek") : "drv-ek";
  const partner = findPartner(partnerId);
  const jobs = db.trips
    .filter((t) => t.status !== "cancelled" && t.status !== "pending_payment")
    .flatMap((trip) => trip.legs.filter((leg) => leg.type === "van" && leg.partnerId === partnerId).map((leg) => ({ trip, leg })))
    .sort((a, b) => (a.leg.date + a.leg.time > b.leg.date + b.leg.time ? -1 : 1));
  const payouts = db.payouts.filter((p) => p.partnerId === partnerId);
  return { partner, jobs, payouts };
}
