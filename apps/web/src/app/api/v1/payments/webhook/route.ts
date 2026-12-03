import { NextRequest, NextResponse } from "next/server";
import { verifyWebhookSignature } from "@seatoo/server/payments";
import { confirmCheckout } from "../confirm";

const PAID_EVENTS = new Set(["checkout.session.completed", "checkout.session.async_payment_succeeded"]);

/**
 * Stripe webhook. The `Stripe-Signature` header must match STRIPE_WEBHOOK_SECRET; even then the
 * payload is only used to learn the session id — the session is re-read from Stripe before
 * anything is marked paid.
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!verifyWebhookSignature(raw, req.headers.get("stripe-signature")))
    return NextResponse.json({ error: "invalid_signature" }, { status: 400 });
  let event: { type?: string; data?: { object?: { id?: string; object?: string } } };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "invalid_webhook" }, { status: 400 });
  }
  const obj = event.data?.object;
  if (!PAID_EVENTS.has(event.type ?? "") || obj?.object !== "checkout.session" || !obj.id) return NextResponse.json({ received: true });
  const result = await confirmCheckout(obj.id);
  return NextResponse.json({ received: true, ...result });
}
