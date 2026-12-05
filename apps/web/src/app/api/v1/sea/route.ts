import { NextRequest, NextResponse } from "next/server";
import { seaReport } from "@seatoo/server/sea";
import { routeParam } from "@/lib/api";

/**
 * GET ?route= (default lipe) → that island's sea forecast (3 days) + season (V-8, I-1).
 * Guidance only: boat operators decide sailings. 400 unknown_route.
 */
export async function GET(req: NextRequest) {
  const route = routeParam(req);
  if (route instanceof NextResponse) return route;
  return NextResponse.json(await seaReport(fetch, Date.now(), route), {
    headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=600" },
  });
}
