import type { ConciergeBooking } from "@seatoo/domain/concierge";

/** What a guest may see: no internal cost / contribution / commission figures, ID numbers masked. */
export function publicBooking(b: ConciergeBooking) {
  const { estimatedCost, estimatedContribution, resortCommission, ...quote } = b.quote;
  void estimatedCost;
  void estimatedContribution;
  void resortCommission;
  return {
    ...b,
    quote,
    passengers: b.passengers.map((p) => ({ ...p, idNumber: p.idNumber.replace(/.(?=.{4})/g, "•") })),
    payment: b.payment ? { method: b.payment.method, paidAt: b.payment.paidAt } : undefined,
  };
}
