import { NextRequest, NextResponse } from "next/server";
import { issueOtp } from "@seatoo/server/notifications";
import { readJson } from "@/lib/api";

/** POST { phone } → sends an OTP by SMS (sandbox code 123456 when SMS is not configured). */
export async function POST(req: NextRequest) {
  const body = await readJson<{ phone?: string }>(req);
  const digits = String(body?.phone ?? "").replace(/\D/g, "");
  if (digits.length < 9) return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  const result = await issueOtp(digits);
  if (result.mode === "rate_limited") return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (result.mode === "unavailable") return NextResponse.json({ error: "otp_unavailable" }, { status: 503 });
  return NextResponse.json({ ok: true, mode: result.mode });
}
