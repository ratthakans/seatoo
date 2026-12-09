import { NextRequest, NextResponse } from "next/server";
import { getOperatorMagicRun, updateOperatorMagicRun } from "@seatoo/server/orders";
import { readJson } from "@/lib/api";

/**
 * GET /api/v1/operator/magic/[token] — zero-login PDPA-minimized job card for local boat captains.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const run = await getOperatorMagicRun(token);
  if (run === "expired") return NextResponse.json({ error: "link_expired" }, { status: 410 }); // R-19
  if (!run) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ run });
}

/**
 * POST /api/v1/operator/magic/[token] { action: "accept" | "picked_up" | "redeem" }
 * 1-tap captain milestone from LINE OA Magic Link — `"redeem"` unlocks Escrow T+1 payout immediately.
 * R-19: link expires 2 days after the trip (410 link_expired); redeem only on the trip day ±1 and never
 * for a cancelled voucher (409 voucher_not_redeemable).
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ token: string }> }) {
  const { token } = await ctx.params;
  const body = await readJson<{ action?: string }>(req);
  const action = body?.action === "accept" || body?.action === "picked_up" || body?.action === "redeem" ? body.action : null;
  if (!action) return NextResponse.json({ error: "invalid_action" }, { status: 400 });

  const res = await updateOperatorMagicRun(token, action);
  if (!res.ok)
    return NextResponse.json({ error: res.error }, { status: res.error === "not_found" ? 404 : res.error === "link_expired" ? 410 : 409 });
  return NextResponse.json({ run: res.run });
}
