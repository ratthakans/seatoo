import { NextRequest, NextResponse } from "next/server";
import { listOpsVouchers } from "@seatoo/server/orders";
import { requireRole } from "@/lib/api";

/**
 * GET /api/v1/ops/vouchers?date=YYYY-MM-DD — lists Marketplace Color-Coded Vouchers
 * for Partner App (Host / Resort / Driver / Admin) and Backoffice.
 */
export async function GET(req: NextRequest) {
  const auth = await requireRole(req, ["pier", "resort", "driver", "admin"]);
  if (auth instanceof NextResponse) return auth;
  const date = req.nextUrl.searchParams.get("date") || undefined;
  const vouchers = await listOpsVouchers(date);
  return NextResponse.json({ vouchers });
}
