import { NextRequest, NextResponse } from "next/server";
import { readDb, upsertTraveler } from "@seatoo/server/db";
import { verifyOtpCode } from "@seatoo/server/notifications";

export async function POST(req: NextRequest) {
  const { phone, otp, name } = await req.json();
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 9) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  if (!verifyOtpCode(digits, String(otp || ""))) {
    return NextResponse.json({ error: "invalid_otp" }, { status: 400 });
  }

  const existing = readDb().users.find((u) => u.phone === digits);
  const user = existing ?? upsertTraveler(digits, name);
  const res = NextResponse.json({ user });
  res.cookies.set("sid", user.id, { path: "/", httpOnly: true, sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  return res;
}
