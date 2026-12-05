import { NextRequest, NextResponse } from "next/server";
import { validationGateMetrics } from "@seatoo/server/auto-ops";
import { requireRole } from "@/lib/api";

/** GET Validation Gate 2 & Stripe Unit Economics metrics (v8.0, admin only). */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  return NextResponse.json(await validationGateMetrics(), { headers: { "Cache-Control": "no-store" } });
}
