import { NextRequest, NextResponse } from "next/server";
import { recordGuestGateFeedback } from "@seatoo/server/auto-ops";
import { BookingError } from "@seatoo/server/bookings";
import { lookupBlocked, recordLookupMiss } from "@seatoo/server/guest-access";
import { apiError, clientIp, guestKeyFrom, readJson, requestUser } from "@/lib/api";
import { publicBooking } from "../../serialize";

/**
 * POST { feedback: "met_driver" | "needs_help", key?, phone? } — Zero-Staff-at-Airport guest safety net.
 * Proof as for return-boat (R-18): signed-in owner, guest key, or the contact phone typed by the guest.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const body = await readJson<{ feedback?: "met_driver" | "needs_help"; phone?: string; key?: string }>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  const ip = clientIp(req);
  if (await lookupBlocked(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const user = await requestUser(req);
  try {
    const res = await recordGuestGateFeedback(code, body.feedback as "met_driver" | "needs_help", {
      userId: user?.id,
      userPhone: user?.phone,
      key: guestKeyFrom(req, body),
      phone: body.phone,
    });
    return NextResponse.json({
      booking: publicBooking(res.booking),
      opsNotified: res.opsNotified,
      alreadyAlerted: res.alreadyAlerted,
    });
  } catch (e) {
    if (e instanceof BookingError && (e.code === "phone_mismatch" || e.code === "not_found")) await recordLookupMiss(ip);
    return apiError(e);
  }
}
