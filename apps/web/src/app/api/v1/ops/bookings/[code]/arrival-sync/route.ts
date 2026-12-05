import { NextRequest, NextResponse } from "next/server";
import { triggerResortArrivalSync } from "@seatoo/server/auto-ops";
import { opsCaseBooking } from "@seatoo/server/redact";
import { apiError, readJson, requireRole } from "@/lib/api";

/** POST { etaHHMM? } → triggers Moment 3 LINE Arrival Sync to the resort front desk. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const { code } = await ctx.params;
  const body = await readJson<{ etaHHMM?: string }>(req).catch(() => null);
  try {
    const r = await triggerResortArrivalSync(code, body?.etaHHMM);
    return NextResponse.json({
      sent: r.sent,
      provider: r.provider,
      message: r.message,
      booking: opsCaseBooking(r.booking, user.role === "admin" ? "admin" : "pier"),
    });
  } catch (e) {
    return apiError(e);
  }
}
