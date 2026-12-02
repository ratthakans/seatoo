import { NextRequest, NextResponse } from "next/server";
import { createTrip, readDb, upsertTraveler } from "@seatoo/server/db";
import { SESSION_COOKIE, createSession, sessionCookieOptions } from "@seatoo/server/auth";
import { getUser } from "@/lib/session";
import { Cart } from "@seatoo/domain/types";

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ trips: [] });
  return NextResponse.json({ trips: readDb().trips.filter((t) => t.userId === user.id) });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const cart = body.cart as Cart;
  const contact = body.contact as { name: string; phone: string; email?: string };
  if (!cart?.search || !contact?.name || !contact?.phone) {
    return NextResponse.json({ error: "missing_fields" }, { status: 400 });
  }
  if (!cart.transfer && !cart.stay && cart.experiences.length === 0 && cart.rentals.length === 0) {
    return NextResponse.json({ error: "empty_cart" }, { status: 400 });
  }
  let user = await getUser();
  // Only log in a brand-new traveler. An existing account needs OTP — otherwise
  // anyone could take over an account just by booking with its phone number.
  let startSession = false;
  if (!user) {
    const digits = String(contact.phone).replace(/\D/g, "");
    startSession = !readDb().users.some((u) => u.phone === digits);
    user = upsertTraveler(contact.phone, contact.name, contact.email);
  }

  const { trip, splits } = createTrip({
    cart,
    contact,
    passengers: body.passengers ?? cart.passengers,
    pdpaAccepted: Boolean(body.pdpaAccepted),
    userId: user.id,
    discountCode: body.discountCode,
  });
  const res = NextResponse.json({ trip, splits }, { status: 201 });
  if (startSession) res.cookies.set(SESSION_COOKIE, createSession(user.id).token, sessionCookieOptions);
  return res;
}
