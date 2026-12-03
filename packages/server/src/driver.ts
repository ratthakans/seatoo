/**
 * Van runs for drivers (X-2): HDY airport → Pak Bara pier before each boat, and Pak Bara → HDY
 * after each return boat. Built from confirmed Concierge bookings only.
 *
 * Data minimisation (PDPA): a driver gets the lead guest's first name, head count, flight and
 * whether the Host has checked the party in at the airport — no phone, IDs or money.
 */
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { effectiveTrip } from "./bookings";
import { readDb } from "./db";

export interface DriverRunBooking {
  code: string;
  /** Lead guest's first name only. */
  leadName: string;
  pax: number;
  flight: { code: string; scheduledArrival: string } | null;
  /** The Host checked the party in at this run's start point. */
  checkedIn: boolean;
  guaranteeStatus: string | null;
}

export interface DriverRun {
  direction: "to_pier" | "to_airport";
  date: string;
  /**
   * to_pier: the speedboat the guests must catch. to_airport: the boat bringing them back to Pak Bara,
   * or null while the guest hasn't picked a return boat yet.
   */
  boat: string | null;
  pax: number;
  bookings: DriverRunBooking[];
}

const RIDING = new Set<ConciergeBooking["status"]>(["confirmed", "completed"]);

function firstName(name: string) {
  return name.trim().split(/\s+/)[0] ?? "";
}

export async function driverRuns(date: string): Promise<DriverRun[]> {
  const db = await readDb();
  const runs = new Map<string, DriverRun>();
  const add = (direction: DriverRun["direction"], boat: string | null, item: DriverRunBooking) => {
    const key = `${direction}|${boat ?? ""}`;
    const run = runs.get(key) ?? { direction, date, boat, pax: 0, bookings: [] };
    run.bookings.push(item);
    run.pax += item.pax;
    runs.set(key, run);
  };

  for (const b of db.bookings) {
    if (!RIDING.has(b.status)) continue;
    const trip = effectiveTrip(b, db.guaranteeCases);
    const base = { code: b.code, leadName: firstName(b.contact.name), pax: b.passengers.length || b.quote.pax };
    if (trip.date === date) {
      add("to_pier", trip.boat, {
        ...base,
        flight: { code: b.flight.code, scheduledArrival: b.flight.scheduledArrival },
        checkedIn: Boolean(b.checkIn?.airport),
        guaranteeStatus: trip.guarantee?.status ?? null,
      });
    }
    if (b.returnDate === date) {
      add("to_airport", b.returnBoat ?? null, { ...base, flight: null, checkedIn: false, guaranteeStatus: null });
    }
  }

  for (const run of runs.values()) {
    run.bookings.sort(
      (a, b) => (a.flight?.scheduledArrival ?? "").localeCompare(b.flight?.scheduledArrival ?? "") || a.code.localeCompare(b.code),
    );
  }
  return [...runs.values()].sort(
    (a, b) => a.direction.localeCompare(b.direction) * -1 || (a.boat ?? "99:99").localeCompare(b.boat ?? "99:99"),
  );
}
