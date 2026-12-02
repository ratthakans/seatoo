import { Trip } from "@seatoo/domain/types";

/**
 * Lightweight Supabase PostgREST sync adapter.
 * Automatically persists trips & legs to PostgreSQL when NEXT_PUBLIC_SUPABASE_URL
 * and SUPABASE_SERVICE_ROLE_KEY are configured (zero external SDK bloat).
 */
export async function syncTripToSupabase(trip: Trip): Promise<void> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey || url.includes("your-project")) return;

  const headers = {
    apikey: serviceKey,
    Authorization: `Bearer ${serviceKey}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates",
  };

  try {
    await fetch(`${url}/rest/v1/trips`, {
      method: "POST",
      headers,
      body: JSON.stringify({
        code: trip.code,
        user_id: trip.userId,
        status: trip.status,
        contact_name: trip.contact.name,
        contact_phone: trip.contact.phone,
        contact_email: trip.contact.email ?? null,
        travelers: trip.travelers,
        destination: trip.destination,
        origin: trip.from,
        depart_date: trip.date,
        return_date: trip.returnDate,
        flight_code: trip.flight?.code ?? null,
        flight_time: trip.flight?.time ?? null,
        return_flight_code: trip.cart.search.returnFlightCode ?? null,
        dropoff_resort: trip.cart.dropoffResort ?? trip.cart.stay?.slug ?? null,
        passengers_json: trip.passengers ?? [],
        pdpa_accepted_at: trip.pdpaAcceptedAt ?? null,
        cart_json: trip.cart,
        schedule_json: trip.schedule ?? null,
        pricing_json: trip.pricing,
        payment_method: trip.payment?.method ?? null,
        payment_ref: trip.payment?.ref ?? null,
        paid_at: trip.payment?.paidAt ?? null,
        delay_reported: trip.delayReported,
        events_json: trip.events,
        purchased_try_on: trip.purchasedTryOn,
      }),
    });
  } catch {
    // Non-blocking sync; local/tmp cache remains responsive
  }
}
