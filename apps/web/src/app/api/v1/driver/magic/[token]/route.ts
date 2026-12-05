import { NextRequest, NextResponse } from "next/server";
import { getDriverMagicRun } from "@seatoo/server/auto-ops";
import { apiError } from "@/lib/api";

/** GET PDPA-minimized driver run info for the 1-tap LINE magic link page (no phone, ID or money). */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  try {
    return NextResponse.json(await getDriverMagicRun(token), { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    return apiError(e);
  }
}
