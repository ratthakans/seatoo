import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, revokeSession } from "@seatoo/server/auth";
import { requestToken } from "@/lib/api";

export async function POST(req: NextRequest) {
  await revokeSession(requestToken(req));
  const res = NextResponse.json({ ok: true });
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
  return res;
}
