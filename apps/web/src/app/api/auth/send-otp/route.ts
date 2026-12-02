import { NextRequest, NextResponse } from "next/server";
import { issueOtp } from "@seatoo/server/notifications";

export async function POST(req: NextRequest) {
  const { phone } = await req.json();
  const digits = String(phone || "").replace(/\D/g, "");
  if (digits.length < 9) {
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  }
  const result = await issueOtp(digits);
  return NextResponse.json({ ok: true, ...result });
}
