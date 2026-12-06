import { NextRequest, NextResponse } from "next/server";
import { getBooking } from "@seatoo/server/bookings";
import { getOrder } from "@seatoo/server/orders";
import { appUrl } from "@/lib/api";
import { confirmCheckout } from "../confirm";

/**
 * Stripe Checkout sends the guest here after paying (`success_url`). Re-check the session with Stripe
 * (the webhook may not have arrived yet), then show the booking or order wallet page.
 */
export async function GET(req: NextRequest) {
  const orderCode = (req.nextUrl.searchParams.get("order") || "").toUpperCase();
  if (orderCode) {
    const order = await getOrder(orderCode);
    if (!order) return NextResponse.redirect(`${appUrl(req)}/`);
    const ref = order.payment?.chargeId;
    if (order.status === "pending_payment" && ref?.startsWith("cs_")) await confirmCheckout(ref);
    return NextResponse.redirect(`${appUrl(req)}/order/${order.code}`);
  }

  const code = (req.nextUrl.searchParams.get("booking") || "").toUpperCase();
  const booking = await getBooking(code);
  if (!booking) return NextResponse.redirect(`${appUrl(req)}/`);
  const ref = booking.payment?.chargeId;
  if (booking.status === "pending_payment" && ref?.startsWith("cs_")) await confirmCheckout(ref);
  return NextResponse.redirect(`${appUrl(req)}/booking/${booking.code}`);
}
