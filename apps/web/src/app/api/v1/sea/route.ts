import { NextResponse } from "next/server";
import { seaReport } from "@seatoo/server/sea";

/** GET → Koh Lipe sea forecast (3 days) + season (V-8). Guidance only: boat operators decide sailings. */
export async function GET() {
  return NextResponse.json(await seaReport(), { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=600" } });
}
