import { NextRequest, NextResponse } from "next/server";
import { findUserByPhone, upsertTraveler } from "@seatoo/server/db";
import { sandboxStaffLoginBlocked, verifyOtpCode } from "@seatoo/server/notifications";
import { SESSION_COOKIE, createSession, sessionCookieOptions } from "@seatoo/server/auth";
import { readJson } from "@/lib/api";

/**
 * POST { phone, otp, name?, client?: "web" | "app" } → { token, expiresAt, user }
 * Web also gets the token as an httpOnly cookie; the app stores `token` and sends it as Bearer.
 */
export async function POST(req: NextRequest) {
  const body = await readJson<{ phone?: string; otp?: string; name?: string; client?: string }>(req);
  const digits = String(body?.phone ?? "").replace(/\D/g, "");
  if (digits.length < 9) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  if (!(await verifyOtpCode(digits, String(body?.otp ?? "")))) return NextResponse.json({ error: "invalid_otp" }, { status: 400 });

  const existing = await findUserByPhone(digits);
  // R-2: the test code (123456) must never open a staff account on production.
  if (existing && sandboxStaffLoginBlocked(existing.role)) return NextResponse.json({ error: "invalid_otp" }, { status: 400 });
  const user = existing ?? (await upsertTraveler(digits, body?.name));
  const client = body?.client === "app" ? "app" : "web";
  const session = await createSession(user.id, client);
  const res = NextResponse.json({ token: session.token, expiresAt: session.expiresAt, user });
  if (client === "web") res.cookies.set(SESSION_COOKIE, session.token, sessionCookieOptions);
  return res;
}
