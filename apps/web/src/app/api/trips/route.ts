import { NextRequest, NextResponse } from "next/server";
import { createTrip, readDb, upsertTraveler } from "@seatoo/server/db";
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
  if (!user) user = upsertTraveler(contact.phone, contact.name, contact.email);

  const { trip, splits } = createTrip({
    cart,
    contact,
    passengers: body.passengers ?? cart.passengers,
    pdpaAccepted: Boolean(body.pdpaAccepted),
    userId: user.id,
    discountCode: body.discountCode,
  });
  const res = NextResponse.json({ trip, splits }, { status: 201 });
  res.cookies.set("sid", user.id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
