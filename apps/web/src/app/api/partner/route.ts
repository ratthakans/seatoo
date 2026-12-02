import { NextRequest, NextResponse } from "next/server";
import { readDb, updateLeg } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { LegStatus } from "@seatoo/domain/types";

const NEXT: Record<string, LegStatus> = { assigned: "checked_in", accepted: "checked_in", checked_in: "completed" };

export async function POST(req: NextRequest) {
  const user = await getUser();
  const allowed = user && ["driver", "pier", "captain", "shop", "admin"].includes(user.role);
  if (!allowed) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const body = await req.json();
  const partnerId = user.partnerId || (body.partnerId ? String(body.partnerId) : undefined);

  if (body.action === "scan") {
    const raw = String(body.code || "")
      .trim()
      .toUpperCase();
    const tripCode = raw.replace(/^SEATOO:/, "").split(/[\s|]/)[0];
    const trip = readDb().trips.find((t) => t.code === tripCode);
    if (!trip) return NextResponse.json({ error: "ticket_not_found" }, { status: 404 });
    if (trip.status === "cancelled" || trip.status === "pending_payment")
      return NextResponse.json({ error: "ticket_invalid", trip }, { status: 400 });
    const legs = trip.legs
      .filter((l) => (!partnerId || l.partnerId === partnerId) && l.status !== "completed" && l.status !== "declined")
      .sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    const leg = legs[0];
    if (!leg) return NextResponse.json({ error: "no_job_for_partner", trip }, { status: 400 });
    const result = updateLeg(trip.code, leg.id, NEXT[leg.status], user.name);
    return NextResponse.json(result);
  }

  const { tripCode, legId, status } = body;
  const db = readDb();
  const trip = db.trips.find((t) => t.code === tripCode);
  const leg = trip?.legs.find((l) => l.id === legId);
  if (!trip || !leg || (user.role !== "admin" && leg.partnerId !== partnerId)) {
    return NextResponse.json({ error: "not_found" }, { status: 404 });
  }
  if (!["accepted", "checked_in", "completed", "declined"].includes(status))
    return NextResponse.json({ error: "invalid" }, { status: 400 });
  return NextResponse.json(updateLeg(tripCode, legId, status, user.name));
}
