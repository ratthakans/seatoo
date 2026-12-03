import { NextRequest, NextResponse } from "next/server";
import { opsCaseBooking } from "@seatoo/server/redact";
import { isCalendarDate, listOpsBookings } from "@seatoo/server/bookings";
import { requireRole } from "@/lib/api";

/** Most rows one call returns; a search returns fewer. */
const MAX_ROWS = 500;
const MAX_SEARCH_ROWS = 50;

/**
 * GET ?date=YYYY-MM-DD&status=confirmed → bookings travelling that day (after any rebooking).
 * ?from=YYYY-MM-DD → only trips not finished before that day. ?q= → support search (code, name, phone).
 * ?limit= → newest trips only (max 500; a search returns at most 50).
 * Admin and pier (Host). IDs masked; use /api/v1/ops/manifest for full IDs.
 * Each row: { booking, trip: { boat, date, guarantee } }
 */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const role = user.role === "admin" ? "admin" : "pier";
  const params = req.nextUrl.searchParams;
  const from = params.get("from") || undefined;
  if (from && !isCalendarDate(from)) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  const q = params.get("q")?.trim().slice(0, 80) || undefined;
  const asked = Number(params.get("limit"));
  const cap = q ? MAX_SEARCH_ROWS : MAX_ROWS;
  const limit = Number.isInteger(asked) && asked > 0 ? Math.min(asked, cap) : cap;
  const rows = (
    await listOpsBookings({ date: params.get("date") || undefined, status: params.get("status") || undefined, from, q, limit })
  ).map((r) => ({ booking: opsCaseBooking(r.booking, role), trip: r.trip }));
  // Refunds due are counted over every booking, not only the rows asked for, so an old one is never hidden.
  const lateRefunds = role === "admin" ? (await listOpsBookings({})).filter((r) => r.booking.payment?.lateRefundRequired).length : 0;
  return NextResponse.json({
    rows,
    summary: { bookings: rows.length, pax: rows.reduce((s, r) => s + r.booking.quote.pax, 0), lateRefunds },
  });
}
