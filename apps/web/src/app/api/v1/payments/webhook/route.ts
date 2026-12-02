import { NextRequest, NextResponse } from "next/server";
import { readJson } from "@/lib/api";
import { confirmCharge } from "../confirm";

/**
 * Omise webhook. The payload is only used to learn the charge id; the charge is
 * re-fetched from Omise before anything is marked paid.
 */
export async function POST(req: NextRequest) {
  const event = await readJson<{ key?: string; data?: { id?: string; object?: string } }>(req);
  if (!event) return NextResponse.json({ error: "invalid_webhook" }, { status: 400 });
  if (event.key !== "charge.complete" || event.data?.object !== "charge" || !event.data.id) return NextResponse.json({ received: true });
  const result = await confirmCharge(event.data.id);
  return NextResponse.json({ received: true, ...result });
}
