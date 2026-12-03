import { NextRequest, NextResponse } from "next/server";
import { nowIso } from "@seatoo/server/db";
import { fetchAirportSchedule } from "@seatoo/server/flights-api";
import { recordArrival } from "@seatoo/server/bookings";
import { requestUser } from "@/lib/api";

/**
 * Flight watch (Vercel Cron every 15 mins): logs live AeroDataBox HDY arrivals and opens
 * Seamless Arrival Guarantee cases for late flights (C-6).
 */
export async function GET(req: NextRequest) {
  // Vercel Cron sends `Authorization: Bearer $CRON_SECRET`; Admin HQ calls it with an admin session.
  const cronSecret = process.env.CRON_SECRET;
  const fromCron = Boolean(cronSecret) && req.headers.get("authorization") === `Bearer ${cronSecret}`;
  const fromAdmin = (await requestUser(req))?.role === "admin";
  if (!fromCron && !fromAdmin && (cronSecret || process.env.NODE_ENV === "production")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let board;
  try {
    board = await fetchAirportSchedule("HDY");
  } catch {
    return NextResponse.json({ ok: false, source: "error" }, { status: 200 });
  }

  // C-6: delay log + Seamless Arrival Guarantee watch (real data only — never the simulated fallback).
  // Guests and Hosts hear about it through the guarantee case, not this job (X-2: legacy trip alerts removed).
  const guaranteeCasesOpened: string[] = [];
  if (board.source === "aerodatabox-live") {
    for (const f of board.arrivals) guaranteeCasesOpened.push(...(await recordArrival(f, "aerodatabox-live")).opened);
  }

  return NextResponse.json({
    ok: true,
    liveArrivalsScanned: board.arrivals.length,
    source: board.source,
    delayLogged: board.source === "aerodatabox-live" ? board.arrivals.length : 0,
    guaranteeCasesOpened,
    syncedAt: nowIso(),
  });
}
