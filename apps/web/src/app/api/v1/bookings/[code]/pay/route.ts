import { NextRequest, NextResponse } from "next/server";
import { attachCharge, getBooking, markBookingPaid } from "@seatoo/server/bookings";
import { paymentsConfigured, reuseOrCreateCheckout } from "@seatoo/server/payments";
import { kvUpdate } from "@seatoo/server/db";
import { lookupBlocked, ownsBooking, recordLookupMiss } from "@seatoo/server/guest-access";
import { appUrl, clientIp, guestKeyFrom, readJson, requestUser } from "@/lib/api";
import { sandboxPayments } from "../../../payments/confirm";

/**
 * POST { method: "card" | "promptpay" } → { status, checkoutUrl, failureMessage }
 * Amount always comes from the booking, never from the client. Live: reuses an existing open
 * Stripe Checkout Session for the same method (P-26) or creates one; Stripe returns the guest
 * to /api/v1/payments/return, and the webhook confirms too.
 * A2: unknown codes count toward the per-IP limit · switching card ↔ PromptPay while a page is open
 * needs proof (key / signed-in owner) → else 403 owner_only · one pay request per booking at a time
 * (409 pay_in_progress).
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const ip = clientIp(req);
  const body = await readJson<{ method?: string; key?: string }>(req);
  const key = guestKeyFrom(req, body ?? {});
  const user = await requestUser(req);
  const booking = await getBooking(code);
  const owner = !!booking && ownsBooking(booking, { userId: user?.id, userPhone: user?.phone, key });
  if (!owner && (await lookupBlocked(ip))) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (!booking) {
    await recordLookupMiss(ip);
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (booking.status !== "pending_payment") return NextResponse.json({ error: "not_payable", status: booking.status }, { status: 409 });

  const method = body?.method === "promptpay" ? "promptpay" : body?.method === "card" ? "card" : null;
  if (!method) return NextResponse.json({ error: "invalid_method" }, { status: 400 });
  // A2: someone with only the code (QR) must not close the guest's open payment page by switching method
  if (!owner && booking.payment?.chargeId && booking.payment.method !== method)
    return NextResponse.json({ error: "owner_only" }, { status: 403 });
  // A2: one pay request per booking at a time, so two tabs can't each open a Stripe page
  const locked = await kvUpdate<number, boolean>(`pay-lock:${booking.code}`, (cur) =>
    cur && Date.now() - cur < 15_000 ? { next: cur, ttlMs: 15_000, result: true } : { next: Date.now(), ttlMs: 15_000, result: false },
  );
  if (locked) return NextResponse.json({ error: "pay_in_progress" }, { status: 409 });
  try {
    return await pay(req, booking, method);
  } finally {
    await kvUpdate<number, void>(`pay-lock:${booking.code}`, () => ({ next: undefined, ttlMs: 1, result: undefined }));
  }
}

async function pay(req: NextRequest, booking: NonNullable<Awaited<ReturnType<typeof getBooking>>>, method: "card" | "promptpay") {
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
