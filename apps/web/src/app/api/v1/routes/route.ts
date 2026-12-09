import { NextResponse } from "next/server";
import { publicRoutes } from "@seatoo/domain/route-offer";

/**
 * GET → every island route (I-1): Koh Lipe is live, the wave-2 islands are "soon" (info + waitlist only).
 * Each route also carries `highSeasonMonths` and, for a live route, `offer` (price, park, van/boat times,
 * guarantee room cap) so the apps never keep their own copy.
 */
export async function GET() {
  return NextResponse.json({ routes: publicRoutes() }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
}
