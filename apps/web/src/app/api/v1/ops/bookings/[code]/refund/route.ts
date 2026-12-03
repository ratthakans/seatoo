import { NextRequest, NextResponse } from "next/server";
import { refundBooking } from "@seatoo/server/refunds";
import { opsCaseBooking } from "@seatoo/server/redact";
import { apiError, readJson, requireRole } from "@/lib/api";

/**
 * POST { amountThb?, reason? } → { booking } — refund through Stripe (P-20). Admin only.
 * Full amount by default; one refund per booking. A full refund before the trip cancels the booking.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  const { code } = await ctx.params;
  const body = (await readJson<{ amountThb?: unknown; reason?: unknown }>(req)) ?? {};
  try {
    const booking = await refundBooking(code, body, user.name);
    return NextResponse.json({ booking: opsCaseBooking(booking, "admin") });
  } catch (e) {
    return apiError(e);
  }
}
