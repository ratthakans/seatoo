import { NextRequest, NextResponse } from "next/server";
import { issueOtp } from "@seatoo/server/notifications";

export async function POST(req: NextRequest) {
  const { phone } = await req.json();
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 9) {
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  }
  const result = await issueOtp(digits);
  if (result.mode === "rate_limited") return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  if (result.mode === "unavailable") return NextResponse.json({ error: "otp_unavailable" }, { status: 503 });
  return NextResponse.json({ ok: true, ...result });
}
