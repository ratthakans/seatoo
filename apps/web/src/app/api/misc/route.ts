import { NextRequest, NextResponse } from "next/server";
import { nowIso, readDb, writeDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const db = readDb();

  if (body.type === "rental") {
    const user = await getUser();
    if (!user || !["shop", "captain", "admin"].includes(user.role)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    const id = String(body.id);
    db.rentalOff = body.available ? db.rentalOff.filter((x) => x !== id) : Array.from(new Set([...db.rentalOff, id]));
    writeDb(db);
    return NextResponse.json({ rentalOff: db.rentalOff });
  }

  const contact = String(body.contact || "").trim();
  if (!contact) return NextResponse.json({ error: "missing_contact" }, { status: 400 });
  db.waitlist.push({ id: `w${Date.now()}`, destination: String(body.destination), contact, createdAt: nowIso() });
  writeDb(db);
  return NextResponse.json({ ok: true });
}
