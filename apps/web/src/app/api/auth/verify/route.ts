import { NextRequest, NextResponse } from "next/server";
import { readDb, upsertTraveler } from "@seatoo/server/db";
import { verifyOtpCode } from "@seatoo/server/notifications";
import { SESSION_COOKIE, createSession, sessionCookieOptions } from "@seatoo/server/auth";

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
  res.cookies.set(SESSION_COOKIE, createSession(user.id).token, sessionCookieOptions);
  return res;
}
