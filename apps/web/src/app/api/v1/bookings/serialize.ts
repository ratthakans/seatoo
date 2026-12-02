import type { ConciergeBooking, PublicBooking } from "@seatoo/domain/concierge";
import { maskId } from "@seatoo/server/redact";

/** What a guest may see: no internal cost / contribution / commission figures, ID numbers masked. */
export function publicBooking(b: ConciergeBooking): PublicBooking {
  const { estimatedCost, estimatedContribution, resortCommission, ...quote } = b.quote;
  void estimatedCost;
  void estimatedContribution;
  void resortCommission;
  return {
    ...b,
    quote,
    passengers: b.passengers.map((p) => ({ ...p, idNumber: maskId(p.idNumber) })),
    payment: b.payment ? { method: b.payment.method, paidAt: b.payment.paidAt } : undefined,
    holdExpiresAt: b.status === "pending_payment" ? b.holdExpiresAt : undefined,
  };
}
