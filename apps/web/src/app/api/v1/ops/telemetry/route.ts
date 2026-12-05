import { NextRequest, NextResponse } from "next/server";
import { telemetrySummary } from "@seatoo/server/auto-ops";
import { requireRole } from "@/lib/api";

/** GET Route Telemetry & Dynamic Cutoff Engine summary (v8.0). */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  return NextResponse.json(await telemetrySummary(), { headers: { "Cache-Control": "no-store" } });
}
