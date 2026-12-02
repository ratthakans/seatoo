import { NextRequest, NextResponse } from "next/server";
import { readDb } from "@seatoo/server/db";
import { transferOptions } from "@seatoo/domain/engine";

export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const from = sp.get("from") || "hdy";
  const date = sp.get("date") || "";
  const time = sp.get("time") || "08:00";
  const options = transferOptions(from, date, time, readDb().inventory);
  return NextResponse.json({ options });
}
