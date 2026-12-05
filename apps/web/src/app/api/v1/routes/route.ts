import { NextResponse } from "next/server";
import { ROUTES } from "@seatoo/domain/routes";

/** GET → every island route (I-1): Koh Lipe is live, the wave-2 islands are "soon" (info + waitlist only). */
export async function GET() {
  return NextResponse.json({ routes: ROUTES }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
}
