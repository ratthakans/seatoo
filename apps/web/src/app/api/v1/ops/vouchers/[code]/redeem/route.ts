import { NextRequest, NextResponse } from "next/server";
import { redeemVoucher } from "@seatoo/server/orders";
import { requireRole } from "@/lib/api";

/**
 * POST /api/v1/ops/vouchers/[code]/redeem — scans & redeems a Color-Coded QR voucher (`REDEEMED ✓`),
 * unlocking Operator Escrow T+1 payout immediately.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const auth = await requireRole(req, ["pier", "admin"]); // R-11: resorts/drivers no longer release operator payouts;
  if (auth instanceof NextResponse) return auth;
  const { code } = await ctx.params;
  const res = await redeemVoucher(code, `${auth.name} (${auth.role})`);
  if (!res.ok) {
    return NextResponse.json({ error: res.error }, { status: res.error === "not_found" ? 404 : 409 });
  }
  return NextResponse.json({
    redeemed: true,
    alreadyRedeemed: res.alreadyRedeemed,
    orderCode: res.orderCode,
    guestName: res.guestName,
    voucher: res.voucher,
  });
}
