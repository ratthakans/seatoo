import { NextRequest, NextResponse } from "next/server";
import { BookingError, setReturnBoat } from "@seatoo/server/bookings";
import { lookupBlocked, phoneProofBlocked, recordLookupMiss, recordPhoneMiss } from "@seatoo/server/guest-access";
import { apiError, clientIp, guestKeyFrom, readJson, requestUser } from "@/lib/api";
import { publicBooking } from "../../serialize";

/**
 * PUT { returnBoat: "09:30"|"11:30"|"13:30", key?, phone? } → { booking } (B-2, R-18).
 * Proof: signed-in owner, the guest key (body `key`, `?k=` or `X-Booking-Key`), or the contact phone typed by the guest.
 * Errors: invalid_return_boat (400), phone_mismatch (403), not_found (404), booking_closed (409), rate_limited (429).
 */
export async function PUT(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const body = await readJson<{ returnBoat?: unknown; phone?: string; key?: string }>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  const ip = clientIp(req);
  const user = await requestUser(req);
  const key = guestKeyFrom(req, body);
  // A2: a caller with proof is never blocked; a typed phone is limited per booking, not per IP
  if (!user && !key && (await lookupBlocked(ip))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (body.phone && !key && !user && (await phoneProofBlocked(code))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  try {
    const booking = await setReturnBoat(code, body.returnBoat, {
      userId: user?.id,
      userPhone: user?.phone,
      key,
      phone: body.phone,
    });
    return NextResponse.json({ booking: publicBooking(booking) });
  } catch (e) {
    if (e instanceof BookingError && e.code === "not_found") await recordLookupMiss(ip);
    if (e instanceof BookingError && e.code === "phone_mismatch" && body.phone) await recordPhoneMiss(code);
    return apiError(e);
  }
}
