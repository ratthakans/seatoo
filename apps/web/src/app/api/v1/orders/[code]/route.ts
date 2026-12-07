import { NextRequest, NextResponse } from "next/server";
import { getOrder, redactOrderForGuest, rescheduleOrderVoucher } from "@seatoo/server/orders";
import { readJson } from "@/lib/api";

/**
 * GET /api/v1/orders/[code] — returns full Marketplace Order + Color-Coded Vouchers + Tomorrow's Briefing.
 * Strips operator-only `magicToken` before sending to guest clients.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const order = await getOrder(code);
  if (!order) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ order: redactOrderForGuest(order) });
}

/**
 * PATCH /api/v1/orders/[code] — 1-tap Weather Promise reschedule for an issued voucher.
 * Body: { voucherCode: string, date: "YYYY-MM-DD" }
 */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const { code } = await ctx.params;
  const body = await readJson<{ voucherCode?: string; date?: string }>(req);
  if (!body?.voucherCode || !body?.date) return NextResponse.json({ error: "invalid_input" }, { status: 400 });
  const res = await rescheduleOrderVoucher(code, body.voucherCode, body.date);
  if (!res.ok) return NextResponse.json({ error: res.error }, { status: res.error === "not_found" ? 404 : 400 });
  return NextResponse.json({ order: redactOrderForGuest(res.order) });
}
