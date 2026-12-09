import { NextRequest, NextResponse } from "next/server";
import { createConciergeBooking, type CreateBookingInput } from "@seatoo/server/bookings";
import { apiError, readJson, requestUser } from "@/lib/api";
import { guestKey, guestSecret } from "@seatoo/server/guest-access";
import { publicBooking } from "./serialize";

/**
 * POST { flightCode, date, returnDate, resortSlug?, contact, passengers[], pdpaAccepted }
 * → 201 { booking, guestKey } in pending_payment. Keep `guestKey` with the code (R-18): it unlocks full data + guest actions. Price, boat and cutoff are decided server-side.
 * Errors: not_eligible | lands_after_cutoff | unknown_flight | flight_quota_full (409) | invalid_* | pdpa_required
 */
export async function POST(req: NextRequest) {
  const body = await readJson<Omit<CreateBookingInput, "userId">>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  const idempotencyKey = req.headers.get("idempotency-key")?.trim() || body.idempotencyKey;
  try {
    guestSecret(); // A2: no secret → fail before any seat is held
    const booking = await createConciergeBooking({ ...body, idempotencyKey, userId: (await requestUser(req))?.id });
    return NextResponse.json({ booking: publicBooking(booking), guestKey: guestKey(booking.code) }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
