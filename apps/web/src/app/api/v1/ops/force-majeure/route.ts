import { NextRequest, NextResponse } from "next/server";
import { openForceMajeure } from "@seatoo/server/bookings";
import { apiError, readJson, requireRole } from "@/lib/api";

/** POST { bookingCodes: string[], note? } → open force-majeure cases (sailings suspended). Admin only. */
export async function POST(req: NextRequest) {
  const user = requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  const body = await readJson<{ bookingCodes?: string[]; note?: string }>(req);
  if (!Array.isArray(body?.bookingCodes) || body.bookingCodes.length === 0) return NextResponse.json({ error: "booking_codes_required" }, { status: 400 });
  try {
    const cases = body.bookingCodes.map((c) => openForceMajeure(String(c), user.name, body.note));
    return NextResponse.json({ cases });
  } catch (e) {
    return apiError(e);
  }
}
