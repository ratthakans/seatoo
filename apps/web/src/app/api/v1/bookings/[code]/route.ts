import { NextRequest, NextResponse } from "next/server";
import { getBooking } from "@seatoo/server/bookings";
import { readDb } from "@seatoo/server/db";
import { publicBooking } from "../serialize";

/** GET → booking by code (the code is the guest's ticket; it is shared in their WhatsApp/email). */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const booking = await getBooking(code);
  if (!booking) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const guarantee = booking.guaranteeCaseId ? (await readDb()).guaranteeCases.find((c) => c.id === booking.guaranteeCaseId) : undefined;
  return NextResponse.json({
    booking: publicBooking(booking),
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
