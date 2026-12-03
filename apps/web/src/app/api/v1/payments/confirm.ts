import { getBooking, markBookingPaid } from "@seatoo/server/bookings";
import { retrieveCheckout } from "@seatoo/server/payments";

/**
 * Confirm a payment by re-reading the Checkout Session from Stripe (never trust a posted payload).
 * Marks the matching booking (metadata.bookingCode) as paid only if the session is paid in THB for
 * the exact amount we expect. Saves the PaymentIntent id, which refunds use.
 */
export async function confirmCheckout(sessionId: string): Promise<{ confirmed: boolean; ref?: string; reason?: string }> {
  const session = await retrieveCheckout(sessionId);
  if (!session) return { confirmed: false, reason: "session_not_found" };
  if (session.status !== "successful") return { confirmed: false, reason: `status_${session.status}` };
  if (session.currency !== "THB") return { confirmed: false, reason: "currency" };

  const bookingCode = session.metadata.bookingCode?.toUpperCase();
  if (!bookingCode) return { confirmed: false, reason: "no_reference" };
  const b = await getBooking(bookingCode);
  if (!b) return { confirmed: false, reason: "booking_not_found" };
  if (Math.abs(b.quote.total - session.amountThb) > 0.001) return { confirmed: false, reason: "amount_mismatch" };
  await markBookingPaid(b.code, session.method, session.paymentIntentId ?? session.id, session.email ?? undefined);
  return { confirmed: true, ref: b.code };
}

export { sandboxPayments } from "@seatoo/server/payments";
