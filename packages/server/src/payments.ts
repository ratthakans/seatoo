/**
 * Omise (Opn Payments) THB charges — cards (C-5) and PromptPay.
 * Without OMISE_SECRET_KEY everything runs in "local" mode (no real money moves).
 *
 * Amounts are always computed server-side by the caller; never trust a client amount.
 */

const OMISE_API = "https://api.omise.co";

export type ChargeStatus = "successful" | "pending" | "failed" | "expired" | "reversed" | "unknown";

export interface ChargeResult {
  provider: "omise" | "local";
  chargeId: string | null;
  status: ChargeStatus;
  /** 3-D Secure page the guest must open to finish a card payment. */
  authorizeUri?: string | null;
  qrImageUrl?: string | null;
  failureMessage?: string | null;
}

export function paymentsConfigured() {
  return Boolean(process.env.OMISE_SECRET_KEY);
}

function authHeader() {
  return `Basic ${Buffer.from(`${process.env.OMISE_SECRET_KEY}:`).toString("base64")}`;
}

async function omise(path: string, init?: { method?: string; body?: Record<string, string> }) {
  const res = await fetch(`${OMISE_API}${path}`, {
    method: init?.method ?? "GET",
    headers: { Authorization: authHeader(), "Content-Type": "application/x-www-form-urlencoded" },
    body: init?.body ? new URLSearchParams(init.body).toString() : undefined,
  });
  const data = await res.json().catch(() => ({}));
  // Omise payloads are loosely typed; callers narrow each field they read.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return { ok: res.ok, data } as { ok: boolean; data: Record<string, any> };
}

function toStatus(s: unknown): ChargeStatus {
  return s === "successful" || s === "pending" || s === "failed" || s === "expired" || s === "reversed" ? s : "unknown";
}

/**
 * Charge a card token created in the browser/app by Omise.js / Omise SDK.
 * If the card needs 3-D Secure, status is "pending" and `authorizeUri` must be opened.
 */
export async function chargeCard(opts: {
  amountThb: number;
  cardToken: string;
  description: string;
  metadata: Record<string, string>;
  returnUri: string;
}): Promise<ChargeResult> {
  if (!paymentsConfigured()) return { provider: "local", chargeId: null, status: "successful" };
  const body: Record<string, string> = {
    amount: String(Math.round(opts.amountThb * 100)),
    currency: "THB",
    card: opts.cardToken,
    description: opts.description,
    return_uri: opts.returnUri,
  };
  for (const [k, v] of Object.entries(opts.metadata)) body[`metadata[${k}]`] = v;
  const { ok, data } = await omise("/charges", { method: "POST", body });
  if (!ok) return { provider: "omise", chargeId: null, status: "failed", failureMessage: data?.message ?? "charge_failed" };
  return {
    provider: "omise",
    chargeId: data.id ?? null,
    status: toStatus(data.status),
    authorizeUri: data.authorize_uri ?? null,
    failureMessage: data.failure_message ?? null,
  };
}

/** PromptPay QR (Thai guests). The QR is paid out-of-band; the webhook confirms it. */
export async function chargePromptPay(opts: {
  amountThb: number;
  description: string;
  metadata: Record<string, string>;
}): Promise<ChargeResult> {
  if (!paymentsConfigured()) return { provider: "local", chargeId: null, status: "pending", qrImageUrl: null };
  const amount = String(Math.round(opts.amountThb * 100));
  const src = await omise("/sources", { method: "POST", body: { type: "promptpay", amount, currency: "THB" } });
  if (!src.ok || !src.data.id) return { provider: "omise", chargeId: null, status: "failed", failureMessage: "source_failed" };
  const body: Record<string, string> = { amount, currency: "THB", source: src.data.id, description: opts.description };
  for (const [k, v] of Object.entries(opts.metadata)) body[`metadata[${k}]`] = v;
  const { ok, data } = await omise("/charges", { method: "POST", body });
  if (!ok) return { provider: "omise", chargeId: null, status: "failed", failureMessage: data?.message ?? "charge_failed" };
  return {
    provider: "omise",
    chargeId: data.id ?? null,
    status: toStatus(data.status),
    qrImageUrl: data?.source?.scannable_code?.image?.download_uri ?? null,
  };
}

/**
 * Re-read a charge from Omise. Webhooks must call this instead of trusting the
 * posted payload, so a forged webhook can't mark a booking as paid.
 */
export async function retrieveCharge(chargeId: string): Promise<{
  id: string;
  status: ChargeStatus;
  amountThb: number;
  currency: string;
  metadata: Record<string, string>;
  method: "card" | "promptpay";
} | null> {
  if (!paymentsConfigured() || !/^chrg_[A-Za-z0-9_]+$/.test(chargeId)) return null;
  const { ok, data } = await omise(`/charges/${chargeId}`);
  if (!ok || !data?.id) return null;
  return {
    id: data.id,
    status: toStatus(data.status),
    amountThb: Number(data.amount ?? 0) / 100,
    currency: String(data.currency ?? "").toUpperCase(),
    metadata: (data.metadata ?? {}) as Record<string, string>,
    method: data?.source?.type === "promptpay" ? "promptpay" : "card",
  };
}

/** Local/dev only: no Omise key and not production (or PAYMENTS_SANDBOX=1). */
export function sandboxPayments() {
  if (paymentsConfigured()) return false;
  return process.env.NODE_ENV !== "production" || process.env.PAYMENTS_SANDBOX === "1";
}

/**
 * Refund part or all of a charge (P-20). Omise refunds are not idempotent, so first read how much
 * the charge has already had refunded: if a previous attempt went through but we never recorded it,
 * return that refund instead of paying out twice.
 */
export async function refundCharge(
  chargeId: string,
  amountThb: number,
  metadata: Record<string, string>,
): Promise<{ ok: true; refundId: string } | { ok: false; error: string }> {
  if (!/^chrg_[A-Za-z0-9_]+$/.test(chargeId)) return { ok: false, error: "invalid_charge" };
  const satang = Math.round(amountThb * 100);
  const charge = await omise(`/charges/${chargeId}`);
  if (!charge.ok || !charge.data?.id) return { ok: false, error: charge.data?.message ?? "charge_not_found" };
  const refunds: Array<{ id: string; amount: number; metadata?: Record<string, string> }> = charge.data.refunds?.data ?? [];
  const earlier = refunds.find((r) => r.metadata?.booking === metadata.booking && r.amount === satang);
  if (earlier) return { ok: true, refundId: earlier.id };
  const body: Record<string, string> = { amount: String(satang) };
  for (const [k, v] of Object.entries(metadata)) body[`metadata[${k}]`] = v;
  const { ok, data } = await omise(`/charges/${chargeId}/refunds`, { method: "POST", body });
  if (!ok || !data?.id) return { ok: false, error: data?.message ?? "refund_failed" };
  return { ok: true, refundId: String(data.id) };
}
