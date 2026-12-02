import { NextRequest, NextResponse } from "next/server";
import { advisoryPreset, readDb, today, writeDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { SeaLevel } from "@seatoo/domain/types";

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user || !["captain", "pier", "admin"].includes(user.role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }
  const { level } = await req.json();
  if (!["calm", "moderate", "suspended"].includes(level)) return NextResponse.json({ error: "invalid" }, { status: 400 });

  const db = readDb();
  const adv = advisoryPreset(level as SeaLevel, user.name);
  db.advisories = db.advisories.filter((a) => a.destination !== adv.destination).concat(adv);

  // Notify travellers on the island or arriving in the next 2 days
  const t = today();
  db.trips.forEach((trip) => {
    if (trip.destination !== adv.destination || trip.status === "cancelled" || trip.status === "completed") return;
    if (trip.date > t && trip.date > new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10)) return;
    trip.events.push({
      at: adv.updatedAt,
      kind: level === "calm" ? "info" : "warning",
      text: { th: `ประกาศสภาพทะเล: ${adv.note.th}`, en: `Sea update: ${adv.note.en}` },
    });
  });
  writeDb(db);
  return NextResponse.json({ advisory: adv });
}
