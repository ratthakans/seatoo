import { NextRequest, NextResponse } from "next/server";
import { expireUnpaidBookings } from "@seatoo/server/bookings";
import { readDb } from "@seatoo/server/db";
import { samePhone } from "@seatoo/domain/phone";
import { requestUser } from "@/lib/api";
import { publicBooking } from "../bookings/serialize";

/**
 * GET → { user, bookings: PublicBooking[] } for the logged-in user (cookie or Bearer).
 * Includes bookings made before login with the same phone (guests book first, sign in later).
 */
export async function GET(req: NextRequest) {
  const user = await requestUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  await expireUnpaidBookings();
  const bookings = (await readDb()).bookings
    .filter((b) => b.userId === user.id || samePhone(b.contact?.phone, user.phone))
    .map((b) => publicBooking(b, true));
  return NextResponse.json({ user, bookings });
}
