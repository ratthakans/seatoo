import { NextRequest, NextResponse } from "next/server";
import { attachCharge, getBooking, markBookingPaid } from "@seatoo/server/bookings";
import { chargeCard, chargePromptPay, paymentsConfigured } from "@seatoo/server/payments";
import { appUrl, readJson } from "@/lib/api";
import { sandboxPayments } from "../../../payments/confirm";

/**
 * POST { method: "card", cardToken } | { method: "promptpay" }
 * Amount always comes from the booking, never from the client.
 * → { status: "successful" | "pending" | "failed", authorizeUri?, qrImageUrl? }
 *   card + 3-D Secure: open `authorizeUri`; Omise returns the guest to /api/v1/payments/return.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const booking = await getBooking(code);
  if (!booking) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (booking.status !== "pending_payment") return NextResponse.json({ error: "not_payable", status: booking.status }, { status: 409 });

  const body = await readJson<{ method?: string; cardToken?: string }>(req);
  const method = body?.method === "promptpay" ? "promptpay" : body?.method === "card" ? "card" : null;
  if (!method) return NextResponse.json({ error: "invalid_method" }, { status: 400 });

  if (!paymentsConfigured()) {
    if (!sandboxPayments()) return NextResponse.json({ error: "payments_unavailable" }, { status: 503 });
    await markBookingPaid(booking.code, method);
    return NextResponse.json({ status: "successful", provider: "sandbox" });
  }

  const description = `SEATOO ${booking.code}`;
  const metadata = { bookingCode: booking.code };
  if (method === "card") {
    if (!body?.cardToken || !/^tokn_[A-Za-z0-9_]+$/.test(body.cardToken))
      return NextResponse.json({ error: "invalid_card_token" }, { status: 400 });
    const r = await chargeCard({
      amountThb: booking.quote.total,
      cardToken: body.cardToken,
      description,
      metadata,
      returnUri: `${appUrl(req)}/api/v1/payments/return?booking=${booking.code}`,
    });
    await attachCharge(booking.code, "card", r.chargeId);
    if (r.status === "successful") await markBookingPaid(booking.code, "card", r.chargeId ?? undefined);
    return NextResponse.json({ status: r.status, authorizeUri: r.authorizeUri ?? null, failureMessage: r.failureMessage ?? null });
  }

  const r = await chargePromptPay({ amountThb: booking.quote.total, description, metadata });
  await attachCharge(booking.code, "promptpay", r.chargeId);
  return NextResponse.json({ status: r.status, qrImageUrl: r.qrImageUrl ?? null, failureMessage: r.failureMessage ?? null });
}
