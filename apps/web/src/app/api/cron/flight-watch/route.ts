import { NextRequest, NextResponse } from "next/server";
import { nowIso, readDb, today } from "@seatoo/server/db";
import { fetchAirportSchedule } from "@seatoo/server/flights-api";
import { recordArrival } from "@seatoo/server/bookings";
import { cronAllowed } from "@/lib/api";

/**
 * Flight watch (Vercel Cron every 15 mins): logs live AeroDataBox HDY arrivals, opens
 * Seamless Arrival Guarantee cases and triggers Auto-Delay WhatsApp (C-6, v8.0).
 *
 * Cost guardrail (v8.0): skips external Flight API calls when there are no confirmed bookings
 * travelling today (unless `?force=1` is passed by ops), keeping API spend ≤ 3–5 THB/trip.
 */
export async function GET(req: NextRequest) {
  if (!(await cronAllowed(req))) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const force = req.nextUrl.searchParams.get("force") === "1";
  const day = today();
  if (!force) {
    const db = await readDb();
    const activeToday = db.bookings.some((b) => b.status === "confirmed" && b.date === day);
    if (!activeToday) {
      return NextResponse.json({
        ok: true,
        skipped: "no_active_bookings_today",
        liveArrivalsScanned: 0,
        source: "skipped",
        delayLogged: 0,
        guaranteeCasesOpened: [],
        syncedAt: nowIso(),
      });
    }
  }

  let board;
  try {
    board = await fetchAirportSchedule("HDY");
  } catch {
    return NextResponse.json({ ok: false, source: "error" }, { status: 200 });
  }

  // C-6 / v8.0: delay log + Seamless Arrival Guarantee watch + Auto-Delay WhatsApp (real data only).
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
