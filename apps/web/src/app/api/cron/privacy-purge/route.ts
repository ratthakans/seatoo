import { NextRequest, NextResponse } from "next/server";
import { purgeOldIds } from "@seatoo/server/privacy";
import { apiError, cronAllowed } from "@/lib/api";

/**
 * Daily at 11:00 Bangkok (Vercel Cron, 04:00 UTC): mask ID / passport numbers 90 days after the trip
 * (PDPA retention, privacy policy §6). Safe to run again.
 */
export async function GET(req: NextRequest) {
  if (!(await cronAllowed(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await purgeOldIds());
  } catch (e) {
    return apiError(e);
  }
}
