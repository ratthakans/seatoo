import type { BookingRefund, ConciergeBooking } from "@seatoo/domain/concierge";
import { callApi, type ApiResult } from "@/components/backoffice/views/api";

/**
 * P-20 · Admin refunds from /dashboard via POST /api/v1/ops/bookings/{code}/refund.
 * The server owns the rules (one refund per booking, Stripe, cancelling on a full refund); this
 * module only decides what to show and checks the amount field before sending it.
 */

export type RefundablePick = Pick<ConciergeBooking, "quote"> & {
  payment?: { paidAt?: string; refund?: Pick<BookingRefund, "status" | "amountThb"> };
};

/** `refundable`: paid and no refund yet (or a pending one the server may still reject). */
export type RefundState = "not_paid" | "refundable" | "pending" | "done";

export function refundState(b: RefundablePick): RefundState {
  const p = b.payment;
  if (p?.refund?.status === "done") return "done";
  if (!p?.paidAt) return "not_paid";
  if (p.refund?.status === "pending") return "pending";
  return "refundable";
}

/** Show the refund button: paid, and no completed refund. A pending refund is retried by the server or rejected with `refund_in_progress`. */
export const canRefund = (b: RefundablePick) => {
  const s = refundState(b);
  return s === "refundable" || s === "pending";
};

export type AmountCheck = { ok: true; amountThb: number; full: boolean } | { ok: false; error: "invalid_amount" };

/**
 * Amount field → amount to refund. Empty = the full total. Otherwise a number > 0 and ≤ total
 * (commas and spaces allowed, rounded to satang like the server does).
 */
export function checkRefundAmount(input: string, total: number): AmountCheck {
  const raw = input.replace(/[\s,฿]/g, "");
  if (raw === "") return { ok: true, amountThb: total, full: true };
  if (!/^\d+(\.\d+)?$/.test(raw)) return { ok: false, error: "invalid_amount" };
  const amount = Math.round(Number(raw) * 100) / 100;
  if (!(amount > 0) || amount > total) return { ok: false, error: "invalid_amount" };
  return { ok: true, amountThb: amount, full: amount >= total };
}

/** Request body: omit `amountThb` for a full refund (server default), omit an empty reason. */
export function refundBody(check: { amountThb: number; full: boolean }, reason: string): { amountThb?: number; reason?: string } {
  const body: { amountThb?: number; reason?: string } = {};
  if (!check.full) body.amountThb = check.amountThb;
  const r = reason.trim();
  if (r) body.reason = r;
  return body;
}

export function postRefund(code: string, body: { amountThb?: number; reason?: string }): Promise<ApiResult<{ booking: ConciergeBooking }>> {
  return callApi(`/api/v1/ops/bookings/${encodeURIComponent(code)}/refund`, { method: "POST", body });
}
