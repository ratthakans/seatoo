import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@seatoo/server/db";
import { requestUser } from "@/lib/api";

/** GET → { user, bookings } for the logged-in traveler (cookie or Bearer). */
export async function GET(req: NextRequest) {
  const user = requestUser(req);
  if (!user) return NextResponse.json({ user: null, bookings: [] }, { status: 401 });
  const bookings = readDb().bookings.filter((b) => b.userId === user.id);
  return NextResponse.json({ user, bookings });
}
