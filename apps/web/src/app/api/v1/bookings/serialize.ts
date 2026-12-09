import type { ConciergeBooking, PublicBooking } from "@seatoo/domain/concierge";
import { maskId } from "@seatoo/server/redact";
import { maskEmail, maskPhone, shortName } from "@seatoo/server/guest-access";

/**
 * What a guest may see: no internal cost / contribution / commission figures, ID numbers masked.
 * R-18: `full` only for the owner (signed in, or holding the guest key). Anyone else who only has
 * the code (it is on the QR) gets short names and masked phone / email.
 * A2: the public view also drops where the guest stays, who the driver is, staff names and telemetry —
 * it keeps what a driver / Host needs to see on a scanned QR: status, code, flight, boat, cutoff, pax.
 */
export function publicBooking(b: ConciergeBooking, full = true): PublicBooking {
  const { estimatedCost, estimatedContribution, resortCommission, ...quote } = b.quote;
  void estimatedCost;
  void estimatedContribution;
  void resortCommission;
  const { automation, idempotencyKey, userId, roomNumber, ...rest } = b;
  void automation;
  void idempotencyKey;
  void userId;
  const refundDue = !!(
    b.payment &&
    (b.payment.lateRefundRequired || b.payment.duplicateCharges?.length) &&
    b.payment.refund?.status !== "done"
  );
  const holdMs = b.status === "pending_payment" && b.holdExpiresAt ? Date.parse(b.holdExpiresAt) - Date.now() : NaN;
  const pub = {
    ...rest,
    source: full ? rest.source : { ...rest.source, resortSlug: undefined },
    checkIn:
      full || !rest.checkIn
        ? rest.checkIn
        : Object.fromEntries(Object.entries(rest.checkIn).map(([k, v]) => [k, v && { at: v.at, by: "" }])),
    returnConfirmed: full || !rest.returnConfirmed ? rest.returnConfirmed : { at: rest.returnConfirmed.at, by: "" },
    returnReminder: full ? rest.returnReminder : undefined,
    telemetry: full ? rest.telemetry : undefined,
    roomNumber: full ? roomNumber : undefined,
    contact: full
      ? b.contact
      : {
          name: shortName(b.contact.name),
          phone: maskPhone(b.contact.phone) ?? "",
          whatsapp: maskPhone(b.contact.whatsapp),
          email: maskEmail(b.contact.email),
        },
    quote,
    passengers: b.passengers.map((p) => ({ ...p, fullName: full ? p.fullName : shortName(p.fullName), idNumber: maskId(p.idNumber) })),
    payment: b.payment
      ? {
          method: b.payment.method,
          paidAt: b.payment.paidAt,
          refundDue,
          refundReason: !refundDue ? undefined : b.payment.lateRefundRequired ? (b.payment.refundReason ?? "late_paid") : "duplicate",
          refundDueThb: !refundDue
            ? undefined
            : b.payment.lateRefundRequired
              ? b.quote.total
              : b.quote.total * (b.payment.duplicateCharges?.length ?? 0),
          refund: b.payment.refund
            ? {
                status: b.payment.refund.status,
                amountThb: b.payment.refund.amountThb,
                refundedAt: b.payment.refund.refundedAt,
              }
            : undefined,
        }
      : undefined,
    dispatch:
      b.dispatch && !full
        ? { status: b.dispatch.status, vanTime: b.dispatch.vanTime, pickupPoint: b.dispatch.pickupPoint }
        : b.dispatch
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
    holdSecondsLeft: Number.isFinite(holdMs) ? Math.max(0, Math.round(holdMs / 1000)) : undefined,
  };
  return pub as PublicBooking;
}
