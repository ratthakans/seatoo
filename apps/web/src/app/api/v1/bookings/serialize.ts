import type { ConciergeBooking, PublicBooking } from "@seatoo/domain/concierge";
import { maskId } from "@seatoo/server/redact";

/** What a guest may see: no internal cost / contribution / commission figures, ID numbers masked. */
export function publicBooking(b: ConciergeBooking): PublicBooking {
  const { estimatedCost, estimatedContribution, resortCommission, ...quote } = b.quote;
  void estimatedCost;
  void estimatedContribution;
  void resortCommission;
  const { automation, ...rest } = b;
  void automation;
  return {
    ...rest,
    quote,
    passengers: b.passengers.map((p) => ({ ...p, idNumber: maskId(p.idNumber) })),
    payment: b.payment
      ? {
          method: b.payment.method,
          paidAt: b.payment.paidAt,
          refund: b.payment.refund
            ? {
                status: b.payment.refund.status,
                amountThb: b.payment.refund.amountThb,
                refundedAt: b.payment.refund.refundedAt,
              }
            : undefined,
        }
      : undefined,
    dispatch: b.dispatch
      ? {
          driverName: b.dispatch.driverName,
          driverPhoto: b.dispatch.driverPhoto,
          vanPlate: b.dispatch.vanPlate,
          vanTime: b.dispatch.vanTime,
          pickupPoint: b.dispatch.pickupPoint,
          status: b.dispatch.status,
        }
      : undefined,
    holdExpiresAt: b.status === "pending_payment" ? b.holdExpiresAt : undefined,
  };
}
