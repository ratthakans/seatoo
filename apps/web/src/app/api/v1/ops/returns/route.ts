import { NextRequest, NextResponse } from "next/server";
import { returnsOn } from "@seatoo/server/returns";
import { isCalendarDate } from "@seatoo/server/bookings";
import { today } from "@seatoo/server/db";
import { opsCaseBooking } from "@seatoo/server/redact";
import { requireRole } from "@/lib/api";

/**
 * GET ?date=YYYY-MM-DD (default today) → guests going back from Koh Lipe that day (P-18). Admin and pier.
 * `summary.unchosen`: no boat picked yet · `unconfirmed`: picked but no Host has confirmed it with the guest.
 */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const date = req.nextUrl.searchParams.get("date") || today();
  if (!isCalendarDate(date)) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  const role = user.role === "admin" ? "admin" : "pier";
  const bookings = (await returnsOn(date)).map((b) => opsCaseBooking(b, role));
  return NextResponse.json({
    date,
    bookings,
    summary: {
      bookings: bookings.length,
      pax: bookings.reduce((s, b) => s + b.quote.pax, 0),
      unchosen: bookings.filter((b) => !b.returnBoat).length,
      unconfirmed: bookings.filter((b) => b.returnBoat && !b.returnConfirmed).length,
    },
  });
}
