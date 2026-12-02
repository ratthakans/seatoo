import { NextRequest, NextResponse } from "next/server";
import { nowIso, readDb, updateLeg, writeDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user || user.role !== "admin") return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json();
  const db = readDb();
  const at = nowIso();

  switch (body.action) {
    case "assign": {
      const trip = db.trips.find((t) => t.code === body.tripCode);
      const leg = trip?.legs.find((l) => l.id === body.legId);
      if (!trip || !leg) return NextResponse.json({ error: "not_found" }, { status: 404 });
      leg.partnerId = body.partnerId;
      leg.status = "assigned";
      leg.updatedAt = at;
      trip.events.push({
        at,
        kind: "info",
        text: { th: `${leg.title.th} — มอบหมายผู้ให้บริการใหม่`, en: `${leg.title.en} — new provider assigned` },
      });
      writeDb(db);
      return NextResponse.json({ trip });
    }
    case "leg_status":
      return NextResponse.json(updateLeg(body.tripCode, body.legId, body.status, "Seatoo Ops"));
    case "cancel": {
      const trip = db.trips.find((t) => t.code === body.tripCode);
      if (!trip) return NextResponse.json({ error: "not_found" }, { status: 404 });
      trip.status = "cancelled";
      trip.events.push({
        at,
        kind: "warning",
        text: { th: "ทีมงานยกเลิกการจองและดำเนินการคืนเงิน", en: "Cancelled by Seatoo Ops, refund issued" },
      });
      writeDb(db);
      return NextResponse.json({ trip });
    }
    case "payout": {
      const ids: string[] = body.ids ?? [];
      db.payouts.forEach((p) => {
        if (ids.includes(p.id) && p.status === "pending") {
          p.status = "paid";
          p.paidAt = at;
        }
      });
      writeDb(db);
      return NextResponse.json({ payouts: db.payouts });
    }
    default:
      return NextResponse.json({ error: "unknown_action" }, { status: 400 });
  }
}
