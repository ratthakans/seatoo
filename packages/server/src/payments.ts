/**
 * Stripe Checkout (S-10) — THB, cards and PromptPay on Stripe's hosted page.
 * Without STRIPE_SECRET_KEY nothing talks to Stripe ("local" / sandbox mode, no real money moves).
 *
 * Amounts are always computed server-side by the caller; never trust a client amount.
 * Card data never touches SEATOO: the guest types it on checkout.stripe.com.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

const STRIPE_API = "https://api.stripe.com/v1";
/**
 * Pinned so behaviour doesn't change with the account's default version (accounts created after
 * Sept 2026 default to a version where Checkout no longer accepts `payment_method_types`).
 */
export const STRIPE_VERSION = "2026-09-30.endive";

export type ChargeStatus = "successful" | "pending" | "failed" | "expired" | "reversed" | "unknown";
export type PaymentMethod = "card" | "promptpay";

export interface CheckoutResult {
  provider: "stripe";
  /** Checkout Session id (`cs_…`), or null when Stripe refused. */
  sessionId: string | null;
  status: ChargeStatus;
  /** Stripe's hosted payment page — send the guest's browser here. */
  checkoutUrl: string | null;
  failureMessage?: string | null;
  /** True when an existing open or completed session was reused (P-26). */
  reused?: boolean;
  /** Populated when an existing session was already paid on Stripe. */
  paymentIntentId?: string | null;
  email?: string | null;
}

const SESSION_ID = /^cs_(test_|live_)?[A-Za-z0-9_]+$/;
const INTENT_ID = /^pi_[A-Za-z0-9_]+$/;

export function paymentsConfigured() {
  return Boolean(process.env.STRIPE_SECRET_KEY);
}

/** Local/dev only: no Stripe key and not production (or PAYMENTS_SANDBOX=1). */
export function sandboxPayments() {
  if (paymentsConfigured()) return false;
  return process.env.NODE_ENV !== "production" || process.env.PAYMENTS_SANDBOX === "1";
}

async function stripe(path: string, init?: { method?: string; body?: Record<string, string>; idempotencyKey?: string }) {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
    "Content-Type": "application/x-www-form-urlencoded",
    "Stripe-Version": STRIPE_VERSION,
  };
  if (init?.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;
  const res = await fetch(`${STRIPE_API}${path}`, {
    method: init?.method ?? "GET",
    headers,
    body: init?.body ? new URLSearchParams(init.body).toString() : undefined,
  });
  const data = await res.json().catch(() => ({}));
  // Stripe payloads are loosely typed here; callers narrow each field they read.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { ok: res.ok, data } as { ok: boolean; data: Record<string, any> };
}

/**
 * Create a Checkout Session for one booking. The session lives 30 minutes (Stripe's minimum),
 * the same as the seat-hold extension a live attempt gets.
 */
export async function createCheckout(opts: {
  amountThb: number;
  method: PaymentMethod;
  description: string;
  bookingCode: string;
  successUrl: string;
  cancelUrl: string;
  email?: string;
  /** Language of Stripe's page — the site's language, so the guest doesn't switch mid-booking. */
  locale?: "th" | "en";
  /** Optional Stripe Idempotency-Key for safe retries. */
  idempotencyKey?: string;
}): Promise<CheckoutResult> {
  const body: Record<string, string> = {
    mode: "payment",
    "allowed_payment_method_types[0]": opts.method,
    "line_items[0][quantity]": "1",
    "line_items[0][price_data][currency]": "thb",
    "line_items[0][price_data][unit_amount]": String(Math.round(opts.amountThb * 100)),
    "line_items[0][price_data][product_data][name]": opts.description,
    client_reference_id: opts.bookingCode,
    "metadata[bookingCode]": opts.bookingCode,
    "payment_intent_data[metadata][bookingCode]": opts.bookingCode,
    "payment_intent_data[description]": opts.description,
    success_url: opts.successUrl,
    cancel_url: opts.cancelUrl,
    expires_at: String(Math.floor(Date.now() / 1000) + 30 * 60 + 30),
    locale: opts.locale ?? "auto",
  };
  if (opts.email) body.customer_email = opts.email;
  const { ok, data } = await stripe("/checkout/sessions", {
    method: "POST",
    body,
    idempotencyKey: opts.idempotencyKey,
  });
  if (!ok || !data?.id || !data?.url)
    return {
      provider: "stripe",
      sessionId: null,
      status: "failed",
      checkoutUrl: null,
      failureMessage: data?.error?.message ?? "checkout_failed",
    };
  return { provider: "stripe", sessionId: String(data.id), status: "pending", checkoutUrl: String(data.url) };
}

/**
 * P-26: Prevent opening duplicate Stripe Checkout Sessions for the same booking/order.
 * Reuses an existing open session (same payment method) or returns `status: "successful"` if already paid.
 */
export async function reuseOrCreateCheckout(
  opts: Parameters<typeof createCheckout>[0] & { existingSessionId?: string; existingMethod?: PaymentMethod },
): Promise<CheckoutResult> {
  if (opts.existingSessionId && SESSION_ID.test(opts.existingSessionId)) {
    const existing = await retrieveCheckout(opts.existingSessionId);
    // A2: Stripe didn't answer — we can't tell whether the old page is still payable, so don't open another
    if (!existing)
      return { provider: "stripe", sessionId: null, status: "failed", checkoutUrl: null, failureMessage: "previous_checkout_open" };
    if (existing) {
      if (existing.status === "successful") {
        return {
          provider: "stripe",
          sessionId: existing.id,
          status: "successful",
          checkoutUrl: null,
          reused: true,
          paymentIntentId: existing.paymentIntentId,
          email: existing.email,
        };
      }
      if (existing.status === "pending" && existing.method === opts.method && existing.checkoutUrl) {
        return {
          provider: "stripe",
          sessionId: existing.id,
          status: "pending",
          checkoutUrl: existing.checkoutUrl,
          reused: true,
        };
      }
      // R-22: switching card ↔ PromptPay: close the old page first so it can't be paid as well
      if (existing.status === "pending") {
        const closed = await expireCheckout(existing.id);
        if (!closed) {
          const again = await retrieveCheckout(existing.id);
          if (again?.status === "successful")
            return {
              provider: "stripe",
              sessionId: again.id,
              status: "successful",
              checkoutUrl: null,
              reused: true,
              paymentIntentId: again.paymentIntentId,
              email: again.email,
            };
          if (!again || again.status === "pending")
            return { provider: "stripe", sessionId: null, status: "failed", checkoutUrl: null, failureMessage: "previous_checkout_open" };
        }
      }
    }
  }
  return createCheckout(opts);
}

/** R-22: close an open Checkout Session so it can no longer be paid. True when it is closed (or already expired). */
export async function expireCheckout(sessionId: string): Promise<boolean> {
  if (!paymentsConfigured() || !SESSION_ID.test(sessionId)) return false;
  const { ok, data } = await stripe(`/checkout/sessions/${sessionId}/expire`, { method: "POST", body: {} });
  return ok || data?.status === "expired";
}

/**
 * Re-read a Checkout Session from Stripe. Webhooks and the return page call this instead of
 * trusting what was posted, so a forged request can't mark a booking as paid.
 */
export async function retrieveCheckout(sessionId: string): Promise<{
  id: string;
  status: ChargeStatus;
  amountThb: number;
  currency: string;
  metadata: Record<string, string>;
  method: PaymentMethod;
  /** PaymentIntent id (`pi_…`) — what refunds use. */
  paymentIntentId: string | null;
  /** Hosted checkout URL if the session is still open. */
  checkoutUrl: string | null;
  /** Email the guest typed on Stripe's page, if any. */
  email: string | null;
} | null> {
  if (!paymentsConfigured() || !SESSION_ID.test(sessionId)) return null;
  const { ok, data } = await stripe(`/checkout/sessions/${sessionId}`);
  if (!ok || !data?.id) return null;
  const status: ChargeStatus =
    data.payment_status === "paid"
      ? "successful"
      : data.status === "expired"
        ? "expired"
        : data.status === "open" || data.status === "complete"
          ? "pending"
          : "unknown";
  const pi = typeof data.payment_intent === "string" ? data.payment_intent : (data.payment_intent?.id ?? null);
  return {
    id: String(data.id),
    status,
    amountThb: Number(data.amount_total ?? 0) / 100,
    currency: String(data.currency ?? "").toUpperCase(),
    metadata: (data.metadata ?? {}) as Record<string, string>,
    method: (data.payment_method_types ?? [])[0] === "promptpay" ? "promptpay" : "card",
    paymentIntentId: pi && INTENT_ID.test(pi) ? pi : null,
    checkoutUrl: typeof data.url === "string" ? data.url : null,
    email: typeof data.customer_details?.email === "string" ? data.customer_details.email : null,
  };
}

/**
 * Check a webhook's `Stripe-Signature` header (HMAC-SHA256 of `${t}.${rawBody}` with the endpoint
 * secret, within `toleranceSec`). Without STRIPE_WEBHOOK_SECRET this returns false.
 */
export function verifyWebhookSignature(
  rawBody: string,
  header: string | null,
  opts: { secret?: string; nowSec?: number; toleranceSec?: number } = {},
) {
  const secret = opts.secret ?? process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const parts = header.split(",").map((p) => p.trim().split("="));
  const t = parts.find(([k]) => k === "t")?.[1];
  const sigs = parts.filter(([k]) => k === "v1").map(([, v]) => v ?? "");
  if (!t || !/^\d+$/.test(t) || !sigs.length) return false;
  const now = opts.nowSec ?? Math.floor(Date.now() / 1000);
  if (Math.abs(now - Number(t)) > (opts.toleranceSec ?? 300)) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(`${t}.${rawBody}`).digest("hex"));
  return sigs.some((s) => {
    const got = Buffer.from(s);
    return got.length === expected.length && timingSafeEqual(got, expected);
  });
}

/**
 * Refund part or all of a payment (P-20). `paymentRef` is the PaymentIntent (`pi_…`) saved when the
 * booking was paid, or the Checkout Session (`cs_…`) if only that was saved. Before refunding, look for
 * an earlier refund of this booking for the same amount, so a retry never pays out twice; the
 * idempotency key covers two requests racing within Stripe's 24-hour window.
 */
export async function refundCharge(
  paymentRef: string,
  amountThb: number,
  metadata: Record<string, string>,
): Promise<{ ok: true; refundId: string } | { ok: false; error: string }> {
  let intent = INTENT_ID.test(paymentRef) ? paymentRef : null;
  if (!intent && SESSION_ID.test(paymentRef)) intent = (await retrieveCheckout(paymentRef))?.paymentIntentId ?? null;
  if (!intent) return { ok: false, error: "invalid_charge" };
  const satang = Math.round(amountThb * 100);

  const listed = await stripe(`/refunds?payment_intent=${intent}&limit=100`);
  if (!listed.ok) return { ok: false, error: listed.data?.error?.message ?? "charge_not_found" };
  const refunds: Array<{ id: string; amount: number; status?: string; metadata?: Record<string, string> }> = listed.data?.data ?? [];
  const earlier = refunds.find(
    (r) => r.metadata?.booking === metadata.booking && r.amount === satang && r.status !== "failed" && r.status !== "canceled",
  );
  if (earlier) return { ok: true, refundId: earlier.id };

  const body: Record<string, string> = { payment_intent: intent, amount: String(satang) };
  for (const [k, v] of Object.entries(metadata)) body[`metadata[${k}]`] = v;
  const { ok, data } = await stripe("/refunds", { method: "POST", body, idempotencyKey: `refund-${metadata.booking ?? intent}-${satang}` });
  if (!ok || !data?.id) return { ok: false, error: data?.error?.message ?? "refund_failed" };
  return { ok: true, refundId: String(data.id) };
}
