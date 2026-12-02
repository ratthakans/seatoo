import { NextRequest, NextResponse } from "next/server";
import { nowIso, readDb, today, writeDb } from "@seatoo/server/db";
import { fetchAirportSchedule } from "@seatoo/server/flights-api";
import { sendSmsAlert } from "@seatoo/server/notifications";
import { recordArrival } from "@seatoo/server/bookings";
import { requestUser } from "@/lib/api";

/**
 * Auto-Delay Watchdog (Vercel Cron every 15 mins or manual Admin HQ sync).
 * Checks active trips with flights against live AeroDataBox HDY arrivals
 * and flags delayed/canceled flights before landing so Hong Move EV & Pier Desk react early.
 */
export async function GET(req: NextRequest) {
  // Vercel Cron sends `Authorization: Bearer $CRON_SECRET`; Admin HQ calls it with an admin session.
  const cronSecret = process.env.CRON_SECRET;
  const fromCron = Boolean(cronSecret) && req.headers.get("authorization") === `Bearer ${cronSecret}`;
  const fromAdmin = requestUser(req)?.role === "admin";
  if (!fromCron && !fromAdmin && (cronSecret || process.env.NODE_ENV === "production")) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = readDb();
  const t = today();
  const activeWithFlight = db.trips.filter(
    (tr) =>
      tr.status !== "cancelled" &&
      tr.status !== "completed" &&
      tr.flight?.code &&
      tr.date >= t
  );

  let board;
  try {
    board = await fetchAirportSchedule("HDY");
  } catch {
    return NextResponse.json({ checked: 0, flagged: [], source: "error" }, { status: 200 });
  }

  // C-6: delay log + Seamless Arrival Guarantee watch (real data only — never the simulated fallback)
  const guaranteeCasesOpened: string[] = [];
  if (board.source === "aerodatabox-live") {
    for (const f of board.arrivals) guaranteeCasesOpened.push(...recordArrival(f, "aerodatabox-live").opened);
  }

  const arrivalMap = new Map(
    board.arrivals.map((f) => [f.number.replace(/\s+/g, "").toUpperCase(), f])
  );

  const flagged: { tripCode: string; flightCode: string; status: string; revisedTime?: string }[] = [];
  let changed = false;

  for (const trip of activeWithFlight) {
    const normCode = trip.flight!.code.replace(/\s+/g, "").toUpperCase();
    const live = arrivalMap.get(normCode);
    if (!live) continue;

    const statusLower = live.status.toLowerCase();
    const isDelayed =
      live.delayedMinutes >= 15 ||
      statusLower.includes("delay") ||
      statusLower.includes("cancel") ||
      (live.revisedTime && live.revisedTime !== live.scheduledTime);

    if (isDelayed && !trip.delayReported) {
      trip.delayReported = true;
      const at = nowIso();
      const timeNote = live.revisedTime ? ` (${live.scheduledTime} → ${live.revisedTime})` : "";
      trip.events.push({
        at,
        kind: "warning",
        text: {
          th: `ระบบตรวจพบเที่ยวบิน ${live.number} ${live.status}${timeNote} — แจ้งเตือนรถ Hong Move EV และท่าเรือปากบาราอัตโนมัติแล้ว`,
          en: `Auto-detected flight ${live.number} ${live.status}${timeNote} — Hong Move EV & Pak Bara Pier notified automatically`,
        },
      });
      flagged.push({
        tripCode: trip.code,
        flightCode: live.number,
        status: live.status,
        revisedTime: live.revisedTime,
      });
      changed = true;

      // Fire-and-forget SMS alert if ThaiBulkSMS is configured
      sendSmsAlert(
        trip.contact.phone,
        `Seatoo Alert: Flight ${live.number} status is ${live.status}${timeNote}. We have notified your Hong Move EV driver and Pak Bara Pier desk for booking ${trip.code}.`
      ).catch(() => {});
    }
  }

  if (changed) writeDb(db);

  return NextResponse.json({
    ok: true,
    checkedTrips: activeWithFlight.length,
    liveArrivalsScanned: board.arrivals.length,
    source: board.source,
    flagged,
    delayLogged: board.source === "aerodatabox-live" ? board.arrivals.length : 0,
    guaranteeCasesOpened,
    syncedAt: nowIso(),
  });
}
