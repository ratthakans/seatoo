import { NextRequest, NextResponse } from "next/server";
import { runOpsAutomation } from "@seatoo/server/auto-ops";
import { apiError, cronAllowed } from "@/lib/api";

/**
 * Every 10 minutes (Vercel Cron):
 *  - Moment 2: 15 min before van reaches Pak Bara pier → Pier Host alert + WhatsApp pier_welcome
 *  - Moment 3: 15 min before speedboat reaches Koh Lipe pontoon → Resort LINE Arrival Sync
 */
export async function GET(req: NextRequest) {
  if (!(await cronAllowed(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  try {
    return NextResponse.json(await runOpsAutomation());
  } catch (e) {
    return apiError(e);
  }
}
