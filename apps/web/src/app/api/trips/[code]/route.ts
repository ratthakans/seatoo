import { NextRequest, NextResponse } from "next/server";
import { nowIso, payTrip, readDb, writeDb } from "@seatoo/server/db";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const db = readDb();
  const trip = db.trips.find((t) => t.code === code.toUpperCase());
  if (!trip) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const advisory = db.advisories.find((a) => a.destination === trip.destination);
  const splits = db.splits.filter((s) => trip.splitIds.includes(s.id));
  return NextResponse.json({ trip, advisory, splits });
}

export async function PATCH(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const body = await req.json();
  const action = String(body.action || "");

  if (action === "pay") {
    const trip = payTrip(code.toUpperCase(), body.method === "card" ? "card" : "promptpay");
    if (!trip) return NextResponse.json({ error: "not_found" }, { status: 404 });
    return NextResponse.json({ trip });
  }

  const db = readDb();
  const trip = db.trips.find((t) => t.code === code.toUpperCase());
  if (!trip) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const at = nowIso();

  switch (action) {
    case "cancel":
      if (trip.status === "completed" || trip.status === "in_progress") {
        return NextResponse.json({ error: "cannot_cancel" }, { status: 400 });
      }
      trip.status = "cancelled";
      trip.events.push({
        at,
        kind: "warning",
        text: { th: "ยกเลิกการจองแล้ว เงินคืนภายใน 3–5 วันทำการ", en: "Booking cancelled. Refund in 3–5 business days." },
      });
      break;
    case "report_delay": {
      trip.delayReported = true;
      const note = String(body.note || "").trim();
      trip.events.push({
        at,
        kind: "warning",
        text: {
          th: `แจ้งเที่ยวบินล่าช้า${note ? ` (${note})` : ""} — ทีมงานกำลังจัดรอบรถและเรือใหม่ให้`,
          en: `Flight delay reported${note ? ` (${note})` : ""} — we're rearranging your van and boat`,
        },
      });
      break;
    }
    case "buy_tryon": {
      const id = String(body.itemId || "");
      if (id && !trip.purchasedTryOn.includes(id)) trip.purchasedTryOn.push(id);
      trip.events.push({
        at,
        kind: "success",
        text: { th: "สั่งซื้อสินค้าแล้ว จัดส่งถึงบ้านภายใน 3 วัน", en: "Item ordered, delivered home within 3 days" },
      });
      break;
    }
    default:
      return NextResponse.json({ error: "unknown_action" }, { status: 400 });
  }
  writeDb(db);
  return NextResponse.json({ trip });
}
