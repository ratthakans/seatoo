import { NextRequest, NextResponse } from "next/server";
import { getBooking, openForceMajeure } from "@seatoo/server/bookings";
import { apiError, readJson, requireRole } from "@/lib/api";

/** POST { bookingCodes: string[], note? } → open force-majeure cases (sailings suspended). Admin only. */
export async function POST(req: NextRequest) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  const body = await readJson<{ bookingCodes?: string[]; note?: string }>(req);
  if (!Array.isArray(body?.bookingCodes) || body.bookingCodes.length === 0)
    return NextResponse.json({ error: "booking_codes_required" }, { status: 400 });
  // validate every code first so a bad one doesn't leave earlier cases half-written
  const missing: string[] = [];
  for (const c of body.bookingCodes) if ((await getBooking(String(c)))?.status !== "confirmed") missing.push(c);
  if (missing.length) return NextResponse.json({ error: "booking_not_confirmed", bookingCodes: missing }, { status: 404 });
  try {
    const cases = [];
    for (const c of body.bookingCodes) cases.push(await openForceMajeure(String(c), user.name, body.note));
    return NextResponse.json({ cases });
  } catch (e) {
    return apiError(e);
  }
}
