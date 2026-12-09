import { NextRequest, NextResponse } from "next/server";
import { recordGuestGateFeedback } from "@seatoo/server/auto-ops";
import { apiError, readJson, requestUser } from "@/lib/api";
import { publicBooking } from "../../serialize";

/** POST { feedback: "met_driver" | "needs_help", phone? } — Zero-Staff-at-Airport guest safety net. */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const body = await readJson<{ feedback?: "met_driver" | "needs_help"; phone?: string }>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  const user = await requestUser(req);
  try {
    const res = await recordGuestGateFeedback(code, body.feedback as "met_driver" | "needs_help", {
      userId: user?.id,
      phone: body.phone ?? user?.phone,
    });
    return NextResponse.json({
      booking: publicBooking(res.booking),
      opsNotified: res.opsNotified,
      alreadyAlerted: res.alreadyAlerted,
    });
  } catch (e) {
    return apiError(e);
  }
}
