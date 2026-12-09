import { NextRequest, NextResponse } from "next/server";
import { listOpsVouchers } from "@seatoo/server/orders";
import { requireRole } from "@/lib/api";

/**
 * GET /api/v1/ops/vouchers?date=YYYY-MM-DD — lists Marketplace Color-Coded Vouchers
 * for the Pier Host and ops/admin (R-19: resort and driver accounts get 403).
 * Only admin rows carry the operator `magicToken` (it can release the operator payout).
 */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["pier", "admin"]);
  if (auth instanceof NextResponse) return auth;
  const date = req.nextUrl.searchParams.get("date") || undefined;
  const vouchers = await listOpsVouchers(date, { withTokens: auth.role === "admin" });
  return NextResponse.json({ vouchers });
}
