import { NextRequest, NextResponse } from "next/server";
import { fetchAirportSchedule } from "@seatoo/server/flights-api";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const airport = sp.get("airport") || "HDY";
  const refresh = sp.get("refresh") === "1";
  const data = await fetchAirportSchedule(airport, refresh);
  return NextResponse.json(data);
}
