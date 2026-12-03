import { NextRequest, NextResponse } from "next/server";
import { setReturnBoat } from "@seatoo/server/bookings";
import { apiError, readJson, requestUser } from "@/lib/api";
import { publicBooking } from "../../serialize";

/**
 * PUT { returnBoat: "09:30"|"11:30"|"13:30", phone? } → { booking } (B-2).
 * The signed-in owner, or anyone who knows the booking's contact phone, may set it.
 * Errors: invalid_return_boat (400), phone_mismatch (403), not_found (404), booking_closed (409).
 */
export async function PUT(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const body = await readJson<{ returnBoat?: unknown; phone?: string }>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  try {
    const booking = await setReturnBoat(code, body.returnBoat, { userId: (await requestUser(req))?.id, phone: body.phone });
    return NextResponse.json({ booking: publicBooking(booking) });
  } catch (e) {
    return apiError(e);
  }
}
