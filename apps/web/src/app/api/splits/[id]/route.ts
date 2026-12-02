import { NextRequest, NextResponse } from "next/server";
import { nowIso, readDb, writeDb } from "@seatoo/server/db";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const split = readDb().splits.find((s) => s.id === id.toUpperCase());
  if (!split) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ split });
}

export async function POST(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = await req.json();
  const db = readDb();
  const split = db.splits.find((s) => s.id === id.toUpperCase());
  if (!split) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const at = nowIso();

  if (body.participantId) {
    const p = split.participants.find((x) => x.id === body.participantId);
    if (!p) return NextResponse.json({ error: "not_found" }, { status: 404 });
    p.paid = true;
    p.paidAt = at;
  } else {
    const name = String(body.name || "").trim();
    if (!name) return NextResponse.json({ error: "missing_name" }, { status: 400 });
    if (split.participants.length >= split.slots) return NextResponse.json({ error: "full" }, { status: 400 });
    split.participants.push({
      id: `p${Date.now()}`,
      name,
      phone: body.phone || undefined,
      amount: split.perPerson,
      paid: true,
      paidAt: at,
    });
  }

  const trip = db.trips.find((t) => t.code === split.tripCode);
  if (trip) {
    const paid = split.participants.filter((p) => p.paid).length;
    trip.events.push({
      at,
      kind: "success",
      text: { th: `เพื่อนร่วมจ่ายค่าเรือแล้ว ${paid}/${split.slots} คน`, en: `Split payment received: ${paid}/${split.slots} paid` },
    });
  }
  writeDb(db);
  return NextResponse.json({ split });
}
