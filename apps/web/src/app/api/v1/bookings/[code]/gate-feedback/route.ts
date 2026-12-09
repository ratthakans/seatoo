import { NextRequest, NextResponse } from "next/server";
import { recordGuestGateFeedback } from "@seatoo/server/auto-ops";
import { BookingError } from "@seatoo/server/bookings";
import { lookupBlocked, phoneProofBlocked, recordLookupMiss, recordPhoneMiss } from "@seatoo/server/guest-access";
import { apiError, clientIp, guestKeyFrom, readJson, requestUser } from "@/lib/api";
import { publicBooking } from "../../serialize";

/**
 * POST { feedback: "met_driver" | "needs_help", key?, phone? } — Zero-Staff-at-Airport guest safety net.
 * Proof as for return-boat (R-18): signed-in owner, guest key, or the contact phone typed by the guest.
 * A2: `needs_help` on the trip day (±1) needs only the code — it just alerts ops (once per 5 min).
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const body = await readJson<{ feedback?: "met_driver" | "needs_help"; phone?: string; key?: string }>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  const ip = clientIp(req);
  const user = await requestUser(req);
  const key = guestKeyFrom(req, body);
  // A2: a caller with proof is never blocked; a typed phone is limited per booking, not per IP
  if (!user && !key && (await lookupBlocked(ip))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (body.phone && !key && !user && (await phoneProofBlocked(code))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  try {
    const res = await recordGuestGateFeedback(code, body.feedback as "met_driver" | "needs_help", {
      userId: user?.id,
      userPhone: user?.phone,
      key,
      phone: body.phone,
    });
    return NextResponse.json({
      booking: publicBooking(res.booking, res.owner),
      opsNotified: res.opsNotified,
      alreadyAlerted: res.alreadyAlerted,
    });
  } catch (e) {
    if (e instanceof BookingError && e.code === "not_found") await recordLookupMiss(ip);
    if (e instanceof BookingError && e.code === "phone_mismatch" && body.phone) await recordPhoneMiss(code);
    return apiError(e);
  }
}
