import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, revokeSession } from "@seatoo/server/auth";

export async function POST(req: NextRequest) {
  revokeSession(req.cookies.get(SESSION_COOKIE)?.value);
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
