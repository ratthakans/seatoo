import { NextRequest, NextResponse } from "next/server";
import { allowedNextStatuses } from "@seatoo/domain/guarantee";
import { listGuaranteeCases } from "@seatoo/server/bookings";
import { readDb } from "@seatoo/server/db";
import { opsCaseBooking } from "@seatoo/server/redact";
import { requireRole } from "@/lib/api";

/**
 * GET ?all=1 → guarantee cases (open only by default) with their bookings. Admin / pier (Host).
 * Each case carries `next`: the statuses it may move to, so apps don't duplicate the rules.
 */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const all = req.nextUrl.searchParams.get("all") === "1";
  const bookings = (await readDb()).bookings;
  const role = user.role === "admin" ? "admin" : "pier";
  const cases = (await listGuaranteeCases(!all)).map((c) => {
    const b = bookings.find((x) => x.code === c.bookingCode);
    return { ...c, next: allowedNextStatuses(c.status), booking: b ? opsCaseBooking(b, role) : null };
  });
  return NextResponse.json({ cases });
}
