import { NextRequest, NextResponse } from "next/server";
import { islandGuide } from "@seatoo/domain/island-guide";
import { routeParam } from "@/lib/api";

/**
 * GET ?route= (default lipe) → "what to do on the island": per topic, our journal guides + curated
 * partners (V-4). Islands without guides yet get `sections: []` (I-1). 400 unknown_route.
 */
export async function GET(req: NextRequest) {
  const route = routeParam(req);
  if (route instanceof NextResponse) return route;
  return NextResponse.json({ sections: islandGuide(undefined, route.id) }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
}
