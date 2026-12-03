import { NextRequest, NextResponse } from "next/server";
import { getBooking } from "@seatoo/server/bookings";
import { appUrl } from "@/lib/api";
import { confirmCharge } from "../confirm";

/** Omise sends the guest here after 3-D Secure. Verify the charge, then show the booking page. */
export async function GET(req: NextRequest) {
  const code = (req.nextUrl.searchParams.get("booking") || "").toUpperCase();
  const booking = await getBooking(code);
  if (!booking) return NextResponse.redirect(`${appUrl(req)}/`);
  if (booking.payment?.chargeId) await confirmCharge(booking.payment.chargeId);
  return NextResponse.redirect(`${appUrl(req)}/booking/${booking.code}`);
}
