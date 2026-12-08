import { NextRequest, NextResponse } from "next/server";
import { attachOrderCharge, getOrder, markOrderPaid, redactOrderForGuest } from "@seatoo/server/orders";
import { paymentsConfigured, reuseOrCreateCheckout } from "@seatoo/server/payments";
import { appUrl, readJson } from "@/lib/api";
import { sandboxPayments } from "../../../payments/confirm";

/**
 * POST /api/v1/orders/[code]/pay { method: "card" | "promptpay" | "express" }
 * Pays the entire Unified Trip Cart in 1 transaction (Sandbox instant confirm or Stripe Checkout).
 * Reuses an existing open Stripe Checkout Session for the same method (P-26) to prevent duplicate sessions.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const order = await getOrder(code);
  if (!order) return NextResponse.json({ error: "not_found" }, { status: 404 });
  if (order.status !== "pending_payment") {
    return NextResponse.json({ error: "not_payable", status: order.status, order: redactOrderForGuest(order) }, { status: 409 });
  }

  const body = await readJson<{ method?: string }>(req);
  // "express" (Apple Pay / Google Pay) routes through Stripe Checkout Card/Wallet payment sheet
  const method = body?.method === "promptpay" ? "promptpay" : body?.method === "card" || body?.method === "express" ? "card" : null;
  if (!method) return NextResponse.json({ error: "invalid_method" }, { status: 400 });

  if (!paymentsConfigured()) {
    if (!sandboxPayments()) return NextResponse.json({ error: "payments_unavailable" }, { status: 503 });
    const confirmed = await markOrderPaid(order.code, method);
    return NextResponse.json({ status: "successful", provider: "sandbox", order: confirmed ? redactOrderForGuest(confirmed) : null });
  }

  const base = appUrl(req);
  const r = await reuseOrCreateCheckout({
    amountThb: order.pricing.totalThb,
    method,
    description: `SEATOO Trip Order ${order.code} (${order.items.length} items)`,
    bookingCode: order.code,
    successUrl: `${base}/api/v1/payments/return?order=${order.code}`,
    cancelUrl: `${base}/order/${order.code}`,
    email: order.contact.email,
    locale: req.cookies.get("lang")?.value === "en" ? "en" : "th",
    existingSessionId: order.payment?.chargeId,
    existingMethod: order.payment?.method,
  });
  if (r.status === "successful") {
    const confirmed = await markOrderPaid(order.code, method, r.paymentIntentId ?? r.sessionId ?? undefined, r.email ?? undefined);
    return NextResponse.json({
      status: "successful",
      checkoutUrl: null,
      failureMessage: null,
      order: confirmed ? redactOrderForGuest(confirmed) : null,
    });
  }
  if (r.sessionId && !r.reused) await attachOrderCharge(order.code, method, r.sessionId);
  return NextResponse.json({ status: r.status, checkoutUrl: r.checkoutUrl, failureMessage: r.failureMessage ?? null });
}
