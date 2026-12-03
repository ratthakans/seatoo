import { NextRequest, NextResponse } from "next/server";
import { CHECK_IN_POINTS, type CheckInPoint } from "@seatoo/domain/concierge";
import { checkInBooking } from "@seatoo/server/bookings";
import { opsCaseBooking } from "@seatoo/server/redact";
import { apiError, readJson, requireRole } from "@/lib/api";

/**
 * POST { point: "airport" | "pier" | "beach" } → { booking, alreadyCheckedIn }
 * Idempotent (safe to retry offline). "beach" also marks the booking completed.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const { code } = await ctx.params;
  const body = await readJson<{ point?: string }>(req);
  const point = body?.point as CheckInPoint;
  if (!CHECK_IN_POINTS.includes(point)) return NextResponse.json({ error: "invalid_point" }, { status: 400 });
  try {
    const r = await checkInBooking(code, point, user.name);
    return NextResponse.json({
      booking: opsCaseBooking(r.booking, user.role === "admin" ? "admin" : "pier"),
      alreadyCheckedIn: r.alreadyCheckedIn,
    });
  } catch (e) {
    return apiError(e);
  }
}
