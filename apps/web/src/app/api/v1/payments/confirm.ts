import { getBooking, markBookingPaid } from "@seatoo/server/bookings";
import { getOrder, markOrderPaid } from "@seatoo/server/orders";
import { retrieveCheckout } from "@seatoo/server/payments";

/**
 * Confirm a payment by re-reading the Checkout Session from Stripe (never trust a posted payload).
 * Marks the matching booking (`ST-…`) or Marketplace Order (`SO-…`) as paid only if the session
 * is paid in THB for the exact amount we expect.
 */
export async function confirmCheckout(sessionId: string): Promise<{ confirmed: boolean; ref?: string; reason?: string }> {
  const session = await retrieveCheckout(sessionId);
  if (!session) return { confirmed: false, reason: "session_not_found" };
  if (session.status !== "successful") return { confirmed: false, reason: `status_${session.status}` };
  if (session.currency !== "THB") return { confirmed: false, reason: "currency" };

  const refCode = session.metadata.bookingCode?.toUpperCase();
  if (!refCode) return { confirmed: false, reason: "no_reference" };

  if (refCode.startsWith("SO-")) {
    const order = await getOrder(refCode);
    if (!order) return { confirmed: false, reason: "order_not_found" };
    if (Math.abs(order.pricing.totalThb - session.amountThb) > 0.001) return { confirmed: false, reason: "amount_mismatch" };
    await markOrderPaid(order.code, session.method, session.paymentIntentId ?? session.id, session.email ?? undefined);
    return { confirmed: true, ref: order.code };
  }

  const b = await getBooking(refCode);
  if (!b) return { confirmed: false, reason: "booking_not_found" };
  if (Math.abs(b.quote.total - session.amountThb) > 0.001) return { confirmed: false, reason: "amount_mismatch" };
  await markBookingPaid(b.code, session.method, session.paymentIntentId ?? session.id, session.email ?? undefined);
  return { confirmed: true, ref: b.code };
}

export { sandboxPayments } from "@seatoo/server/payments";
