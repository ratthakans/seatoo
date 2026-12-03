/**
 * Data-minimisation views of a booking (PDPA). Full passport/ID numbers only go
 * to the Marine Department manifest (P-13), never to list or case endpoints.
 */
import type { ConciergeBooking } from "@seatoo/domain/concierge";

export function maskId(id: string) {
  return id.replace(/.(?=.{4})/g, "•");
}

/**
 * What SEATOO Hosts and ops need to handle a guarantee case: who, how many, how to
 * reach them, which flight/boat. Same shape as ConciergeBooking so UIs keep working,
 * but ID numbers are masked and payment/internal money details are removed.
 */
export function opsCaseBooking(b: ConciergeBooking, role: "pier" | "admin"): ConciergeBooking {
  const quote = role === "admin" ? b.quote : { ...b.quote, estimatedCost: 0, estimatedContribution: 0, resortCommission: 0 };
  return {
    ...b,
    contact: { name: b.contact.name, phone: b.contact.phone, whatsapp: b.contact.whatsapp },
    passengers: b.passengers.map((p) => ({ ...p, idNumber: maskId(p.idNumber) })),
    quote,
    payment: b.payment
      ? {
          method: b.payment.method,
          paidAt: b.payment.paidAt,
          lateRefundRequired: b.payment.lateRefundRequired,
          // admin sees the refund; the Host only needs to know the money went back
          refund:
            b.payment.refund && (role === "admin" ? b.payment.refund : { ...b.payment.refund, reason: undefined, refundId: undefined }),
        }
      : undefined,
  };
}
