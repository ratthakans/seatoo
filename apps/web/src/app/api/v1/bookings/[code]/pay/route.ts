import { NextRequest, NextResponse } from "next/server";
import { attachCharge, getBooking, markBookingPaid } from "@seatoo/server/bookings";
import { paymentsConfigured, reuseOrCreateCheckout } from "@seatoo/server/payments";
import { appUrl, readJson } from "@/lib/api";
import { sandboxPayments } from "../../../payments/confirm";

/**
 * POST { method: "card" | "promptpay" } → { status, checkoutUrl, failureMessage }
 * Amount always comes from the booking, never from the client. Live: reuses an existing open
 * Stripe Checkout Session for the same method (P-26) or creates one; Stripe returns the guest
 * to /api/v1/payments/return, and the webhook confirms too.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const booking = await getBooking(code);
  if (!booking) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (booking.status !== "pending_payment") return NextResponse.json({ error: "not_payable", status: booking.status }, { status: 409 });

  const body = await readJson<{ method?: string }>(req);
  const method = body?.method === "promptpay" ? "promptpay" : body?.method === "card" ? "card" : null;
  if (!method) return NextResponse.json({ error: "invalid_method" }, { status: 400 });

  if (!paymentsConfigured()) {
    if (!sandboxPayments()) return NextResponse.json({ error: "payments_unavailable" }, { status: 503 });
    await markBookingPaid(booking.code, method);
    return NextResponse.json({ status: "successful", provider: "sandbox" });
  }

  const base = appUrl(req);
  const r = await reuseOrCreateCheckout({
    amountThb: booking.quote.total,
    method,
    description: `SEATOO ${booking.code}`,
    bookingCode: booking.code,
    successUrl: `${base}/api/v1/payments/return?booking=${booking.code}`,
    cancelUrl: `${base}/booking/${booking.code}`,
    email: booking.contact.email,
    // Same language as the site (cookie `lang`, Thai by default), not the browser's
    locale: req.cookies.get("lang")?.value === "en" ? "en" : "th",
    existingSessionId: booking.payment?.chargeId,
    existingMethod: booking.payment?.method,
  });
  if (r.status === "successful") {
    await markBookingPaid(booking.code, method, r.paymentIntentId ?? r.sessionId ?? undefined, r.email ?? undefined);
    return NextResponse.json({ status: "successful", checkoutUrl: null, failureMessage: null });
  }
  if (r.sessionId && !r.reused) await attachCharge(booking.code, method, r.sessionId);
  return NextResponse.json({ status: r.status, checkoutUrl: r.checkoutUrl, failureMessage: r.failureMessage ?? null });
}
