import { NextRequest, NextResponse } from "next/server";
import { delayLog } from "@seatoo/server/bookings";
import { requireRole } from "@/lib/api";

/** GET ?from=YYYY-MM-DD → recorded HDY arrivals (scheduled vs revised) for cutoff calibration. Admin. */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  const rows = await delayLog(req.nextUrl.searchParams.get("from") || undefined);
  const delayed = rows.filter((r) => r.delayMin >= 15).length;
  return NextResponse.json({ rows, summary: { observed: rows.length, delayed15: delayed } });
}
