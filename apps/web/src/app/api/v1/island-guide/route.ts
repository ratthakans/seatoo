import { NextResponse } from "next/server";
import { islandGuide } from "@seatoo/domain/island-guide";

/** GET → "what to do on Koh Lipe": per topic, our journal guides + curated partners (V-4). */
export async function GET() {
  return NextResponse.json({ sections: islandGuide() }, { headers: { "Cache-Control": "public, s-maxage=3600" } });
}
