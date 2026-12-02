import { NextRequest, NextResponse } from "next/server";
import { expireUnpaidBookings } from "@seatoo/server/bookings";
import { readDb } from "@seatoo/server/db";
import { requestUser } from "@/lib/api";
import { publicBooking } from "../bookings/serialize";

/** GET → { user, bookings: PublicBooking[] } for the logged-in user (cookie or Bearer). */
export async function GET(req: NextRequest) {
  const user = requestUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  expireUnpaidBookings();
  const bookings = readDb()
    .bookings.filter((b) => b.userId === user.id)
    .map(publicBooking);
  return NextResponse.json({ user, bookings });
}
