import { NextRequest, NextResponse } from "next/server";
import { listOpsBookings } from "@seatoo/server/bookings";
import { opsCaseBooking } from "@seatoo/server/redact";
import { requireRole } from "@/lib/api";

/**
 * GET ?date=YYYY-MM-DD&status=confirmed → bookings travelling that day (after any rebooking).
 * Admin and pier (Host). IDs masked; use /api/v1/ops/manifest for full IDs.
 * Each row: { booking, trip: { boat, date, guarantee } }
 */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const role = user.role === "admin" ? "admin" : "pier";
  const rows = (
    await listOpsBookings({
      date: req.nextUrl.searchParams.get("date") || undefined,
      status: req.nextUrl.searchParams.get("status") || undefined,
    })
  ).map((r) => ({ booking: opsCaseBooking(r.booking, role), trip: r.trip }));
  const lateRefunds = role === "admin" ? rows.filter((r) => r.booking.payment?.lateRefundRequired).length : 0;
  return NextResponse.json({
    rows,
    summary: { bookings: rows.length, pax: rows.reduce((s, r) => s + r.booking.quote.pax, 0), lateRefunds },
  });
}
