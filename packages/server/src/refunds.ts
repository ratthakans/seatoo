/**
 * Refunds by ops (P-20). One refund per booking, full amount by default.
 *
 * Three steps so a double click or a retry after a timeout can never pay out twice:
 * 1. under the write lock, mark the refund `pending` (a second request now gets `refund_in_progress`);
 * 2. ask Stripe (which first checks for an earlier refund of the same booking — see `refundCharge`);
 * 3. under the lock again, record the result — or clear `pending` if Stripe said no.
 */
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { BookingError } from "./bookings";
import { mutateDb, nowIso } from "./db";
import { paymentsConfigured, refundCharge, sandboxPayments } from "./payments";

/** A pending refund older than this is treated as abandoned (process died mid-request) and may be retried. */
const PENDING_TIMEOUT_MS = 10 * 60 * 1000;

export interface RefundInput {
  /** Defaults to the full amount paid. Must be > 0 and ≤ the booking total. */
  amountThb?: unknown;
  reason?: unknown;
}

export async function refundBooking(bookingCode: string, input: RefundInput, by: string): Promise<ConciergeBooking> {
  const code = String(bookingCode).toUpperCase();
  const reason = typeof input.reason === "string" ? input.reason.trim().slice(0, 500) || undefined : undefined;
  if (input.amountThb !== undefined && (typeof input.amountThb !== "number" || !Number.isFinite(input.amountThb) || input.amountThb <= 0))
    throw new BookingError("invalid_amount");

  const live = paymentsConfigured();
  if (!live && !sandboxPayments()) throw new BookingError("payments_unavailable", 503);

  // 1. claim
  const { chargeId, amountThb } = await mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === code);
    if (!b) throw new BookingError("not_found", 404);
    const p = b.payment;
    if (!p?.paidAt) throw new BookingError("not_paid", 409);
    if (p.refund?.status === "done") throw new BookingError("already_refunded", 409);
    if (p.refund?.status === "pending" && Date.now() - Date.parse(p.refund.requestedAt) < PENDING_TIMEOUT_MS)
      throw new BookingError("refund_in_progress", 409);
    if (live && !p.chargeId) throw new BookingError("no_charge", 409);
    const total = b.quote.total;
    const amount = input.amountThb === undefined ? total : Math.round((input.amountThb as number) * 100) / 100;
    if (amount > total) throw new BookingError("invalid_amount");
    p.refund = { status: "pending", amountThb: amount, reason, by, requestedAt: nowIso(), provider: live ? "stripe" : "local" };
    return { chargeId: p.chargeId, amountThb: amount };
  });

  // 2. pay out
  const result = live
    ? await refundCharge(chargeId!, amountThb, { booking: code }).catch(() => ({ ok: false as const, error: "refund_failed" }))
    : { ok: true as const, refundId: `local_${Date.now()}` };

  // 3. record (throwing inside mutateDb would discard the change, so a failure is raised after saving)
  const saved = await mutateDb((db) => {
    const b = db.bookings.find((x) => x.code === code)!;
    const p = b.payment!;
    if (!result.ok) {
      delete p.refund;
      return null;
    }
    p.refund = { ...p.refund!, status: "done", refundedAt: nowIso(), refundId: result.refundId };
    p.lateRefundRequired = false;
    // A full refund before the trip cancels the booking and frees the seats.
    if (amountThb >= b.quote.total && (b.status === "confirmed" || b.status === "pending_payment")) {
      b.status = "cancelled";
      b.cancelReason = "refunded";
    }
    return b;
  });
  if (!saved) throw new BookingError("refund_failed", 502);
  return saved;
}
