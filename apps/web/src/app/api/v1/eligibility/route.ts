import { NextRequest, NextResponse } from "next/server";
import { CUTOFF_CONFIG, eligibleFlights, tooLateToday } from "@seatoo/domain/concierge";
import { RETURN_FLIGHTS, airlineSite } from "@seatoo/domain/schedule";
import { flightAvailability, isCalendarDate, requireLiveRoute, sameDayLeadMin, seatsLeftByFlight } from "@seatoo/server/bookings";
import { bangkokNowHHMM, today } from "@seatoo/server/db";
import { apiError } from "@/lib/api";

/**
 * GET ?flight=FD3102&date=YYYY-MM-DD → eligibility + seats left on that flight
 * GET (no flight) → every known HDY morning flight with its eligibility, the airline's booking site and
 *   seats left on `date` (V-12), plus return flights. SEATOO doesn't sell air tickets (plan v8 §3.4).
 * `?route=` (I-1): missing → Koh Lipe · 400 unknown_route · 409 route_not_live (island not open for sale yet).
 */
export async function GET(req: NextRequest) {
  try {
    requireLiveRoute(req.nextUrl.searchParams.get("route"));
  } catch (e) {
    return apiError(e);
  }
  const flight = req.nextUrl.searchParams.get("flight");
  const date = req.nextUrl.searchParams.get("date") || today();
  if (!isCalendarDate(date)) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  if (flight) return NextResponse.json({ date, ...(await flightAvailability(date, flight)) });

  const seats = await seatsLeftByFlight(date);
  return NextResponse.json({
    date,
    config: CUTOFF_CONFIG,
    flights: eligibleFlights().map((f) => ({
      ...f,
      airlineUrl: airlineSite(f.flight.airline),
      seatsLeft: seats[f.flight.code] ?? 0,
      // R-21: today and too late to send the van for this flight
      tooLateToday: tooLateToday(date, today(), bangkokNowHHMM(), f.flight.arrive, sameDayLeadMin()),
    })),
    returnFlights: RETURN_FLIGHTS.map((r) => ({ ...r, airlineUrl: airlineSite(r.airline) })),
  });
}
