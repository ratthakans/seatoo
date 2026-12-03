import { NextRequest, NextResponse } from "next/server";
import { CUTOFF_CONFIG, eligibleFlights } from "@seatoo/domain/concierge";
import { flightAvailability } from "@seatoo/server/bookings";
import { today } from "@seatoo/server/db";
import { isCalendarDate } from "@seatoo/server/bookings";

/**
 * GET ?flight=FD3102&date=YYYY-MM-DD → eligibility + seats left on that flight
 * GET (no flight) → every known HDY morning flight with its eligibility
 */
export async function GET(req: NextRequest) {
  const flight = req.nextUrl.searchParams.get("flight");
  const date = req.nextUrl.searchParams.get("date") || today();
  if (!isCalendarDate(date)) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  if (!flight) return NextResponse.json({ config: CUTOFF_CONFIG, flights: eligibleFlights() });
  return NextResponse.json({ date, ...(await flightAvailability(date, flight)) });
}
