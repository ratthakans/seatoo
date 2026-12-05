import { NextRequest, NextResponse } from "next/server";
import { waitlistReport } from "@seatoo/server/waitlist";
import { requireRole } from "@/lib/api";

/** GET → { entries, counts } — island waitlist with a count per not-yet-open island (admin, I-2). */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  return NextResponse.json(await waitlistReport(), { headers: { "Cache-Control": "no-store" } });
}
