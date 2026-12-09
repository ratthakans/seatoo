import { NextRequest, NextResponse } from "next/server";
import { getBooking } from "@seatoo/server/bookings";
import { readDb } from "@seatoo/server/db";
import { guestKey, lookupBlocked, ownsBooking, recordLookupMiss } from "@seatoo/server/guest-access";
import { clientIp, guestKeyFrom, requestUser } from "@/lib/api";
import { publicBooking } from "../serialize";

/**
 * GET → { booking, guarantee, access, guestKey? } (R-18).
 * The code is on the QR, so it is not a secret: without proof the booking comes back masked
 * (`access: "public"`: short names, •••• phone/email). Proof = signed-in owner, or the guest key
 * (`?k=` / `X-Booking-Key`) from the guest's own link → `access: "owner"` + `guestKey` to keep.
 * 30 unknown codes per IP per hour → 429 rate_limited — never for a caller with proof (A2).
 */
export async function GET(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const ip = clientIp(req);
  const booking = await getBooking(code);
  const user = await requestUser(req);
  const owner = !!booking && ownsBooking(booking, { userId: user?.id, userPhone: user?.phone, key: guestKeyFrom(req) });
  if (!owner && (await lookupBlocked(ip))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (!booking) {
    await recordLookupMiss(ip);
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  const guarantee = booking.guaranteeCaseId ? (await readDb()).guaranteeCases.find((c) => c.id === booking.guaranteeCaseId) : undefined;
  return NextResponse.json({
    booking: publicBooking(booking, owner),
    access: owner ? "owner" : "public",
    guestKey: owner ? guestKey(booking.code) : undefined,
    guarantee: guarantee
      ? {
          status: guarantee.status,
          newBoat: guarantee.newBoat,
          newBoatDate: guarantee.newBoatDate,
          overnight: guarantee.overnight?.partnerName,
        }
      : null,
  });
}
