import { NextRequest, NextResponse } from "next/server";
import { sendReturnReminders } from "@seatoo/server/returns";
import { apiError, appUrl, cronAllowed } from "@/lib/api";

/**
 * Daily at 10:00 Bangkok (Vercel Cron, 03:00 UTC): one WhatsApp to every guest going back tomorrow (P-18).
 * Safe to run again: a booking is reminded once.
 */
export async function GET(req: NextRequest) {
  if (!(await cronAllowed(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await sendReturnReminders(appUrl(req)));
  } catch (e) {
    return apiError(e);
  }
}
