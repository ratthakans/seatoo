import { findPartner } from "@seatoo/domain/catalog";
import type { User } from "@seatoo/domain/types";
import { readDb } from "@seatoo/server/db";

/*
 * Server-side data for the LEGACY multi-vendor portals (driver / captain / shop / brand) and the
 * legacy trip/payout tabs of the ops console. These still read the old `trips` model directly —
 * there is no /api/v1 for them and they go away with the trip model (Phase 3 cleanup).
 * New role views (traveler, resort, Host, ops concierge data) call /api/v1 from the client.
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

export function captainData(user: User) {
  const db = readDb();
  const partnerId = user.role === "captain" ? (user.partnerId ?? "cap-yuso") : "cap-yuso";
  const partner = findPartner(partnerId);
  const jobs = db.trips
    .filter((t) => t.status !== "cancelled" && t.status !== "pending_payment")
    .flatMap((trip) =>
      trip.legs
        .filter((leg) => leg.partnerId === partnerId && (leg.type === "longtail" || leg.type === "experience" || leg.type === "return"))
        .map((leg) => ({ trip, leg })),
    )
    .sort((a, b) => (a.leg.date + a.leg.time > b.leg.date + b.leg.time ? -1 : 1));
  const payouts = db.payouts.filter((p) => p.partnerId === partnerId);
  const advisory = db.advisories.find((a) => a.destination === "koh-lipe");
  return { partner, jobs, payouts, advisory };
}

export function shopData() {
  const db = readDb();
  return {
    rentalTrips: db.trips.filter((t) => t.status !== "cancelled" && t.cart.rentals.some((r) => r.qty > 0)),
    rentalOff: db.rentalOff,
  };
}

export function brandData() {
  return { tryOnTrips: readDb().trips.filter((t) => t.status !== "cancelled" && t.cart.tryOn.length > 0) };
}

/** Legacy tabs of the ops console (overview / trips / dispatch / sea advisory / payouts). */
export function adminLegacyData() {
  const db = readDb();
  return {
    trips: db.trips,
    payouts: db.payouts,
    advisory: db.advisories.find((a) => a.destination === "koh-lipe"),
  };
}
