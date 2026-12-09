import { NextRequest, NextResponse } from "next/server";
import { today } from "@seatoo/server/db";
import { driverRuns } from "@seatoo/server/driver";
import { requireRole } from "@/lib/api";

/**
 * GET ?date=YYYY-MM-DD (default: today in Bangkok) → the day's van runs (X-2).
 * Roles: pier, admin (R-3: drivers only see their own booking through the magic link). Lead guest first name, pax, flight and airport check-in only — no phone, IDs or money.
 */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["pier", "admin"]);
  if (user instanceof NextResponse) return user;
  const date = req.nextUrl.searchParams.get("date") || today();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "invalid_date" }, { status: 400 });
  const runs = await driverRuns(date);
  return NextResponse.json({ date, runs, pax: runs.reduce((s, r) => s + r.pax, 0) }, { headers: { "Cache-Control": "no-store" } });
}
