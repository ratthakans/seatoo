import { getBooking, markBookingPaid } from "@seatoo/server/bookings";
import { payTrip, readDb } from "@seatoo/server/db";
import { retrieveCharge } from "@seatoo/server/payments";

/**
 * Confirm a payment by re-reading the charge from Omise (never trust a posted payload).
 * Marks the matching concierge booking (metadata.bookingCode) or legacy trip (metadata.tripCode) as paid
 * only if the charge succeeded in THB for the exact amount we expect.
 */
export async function confirmCharge(chargeId: string): Promise<{ confirmed: boolean; ref?: string; reason?: string }> {
  const charge = await retrieveCharge(chargeId);
  if (!charge) return { confirmed: false, reason: "charge_not_found" };
  if (charge.status !== "successful") return { confirmed: false, reason: `status_${charge.status}` };
  if (charge.currency !== "THB") return { confirmed: false, reason: "currency" };

  const bookingCode = charge.metadata.bookingCode?.toUpperCase();
  if (bookingCode) {
    const b = getBooking(bookingCode);
    if (!b) return { confirmed: false, reason: "booking_not_found" };
    if (Math.abs(b.quote.total - charge.amountThb) > 0.001) return { confirmed: false, reason: "amount_mismatch" };
    markBookingPaid(b.code, charge.method, charge.id);
    return { confirmed: true, ref: b.code };
  }

  const tripCode = charge.metadata.tripCode?.toUpperCase();
  if (tripCode) {
    const trip = readDb().trips.find((t) => t.code === tripCode);
    if (!trip) return { confirmed: false, reason: "trip_not_found" };
    if (Math.abs(trip.pricing.total - charge.amountThb) > 0.001) return { confirmed: false, reason: "amount_mismatch" };
    payTrip(tripCode, charge.method);
    return { confirmed: true, ref: tripCode };
  }
  return { confirmed: false, reason: "no_reference" };
}

/** Local/dev only: no Omise key and not production (or PAYMENTS_SANDBOX=1). */
export function sandboxPayments() {
  if (process.env.OMISE_SECRET_KEY) return false;
  return process.env.NODE_ENV !== "production" || process.env.PAYMENTS_SANDBOX === "1";
}
