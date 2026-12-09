import { NextRequest, NextResponse } from "next/server";
import type { CartLineInput } from "@seatoo/domain/orders";
import type { PassengerManifestEntry } from "@seatoo/domain/types";
import { createOrder, listOrdersForPhone, redactOrderForGuest } from "@seatoo/server/orders";
import { readJson, requestUser } from "@/lib/api";

/**
 * GET /api/v1/orders — lists marketplace orders for the signed-in guest (by phone).
 */
export async function GET(req: NextRequest) {
  const user = await requestUser(req);
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const orders = (await listOrdersForPhone(user.phone)).map(redactOrderForGuest);
  return NextResponse.json({ orders });
}

/**
 * POST /api/v1/orders — creates a multi-item Unified Trip Cart order (Transfer + Stay + Activity).
 * Prices, bundle discounts, park-pass deduplication and conflicts are computed strictly server-side.
 */
export async function POST(req: NextRequest) {
  const user = await requestUser(req);
  const body = await readJson<{
    items?: CartLineInput[];
    contact?: { name?: string; phone?: string; email?: string };
    passengers?: PassengerManifestEntry[];
    whiteLabelResort?: string;
    redeemPoints?: number;
    idempotencyKey?: string;
  }>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });

  const idempotencyKey = req.headers.get("idempotency-key")?.trim() || body.idempotencyKey;
  const res = await createOrder({
    items: Array.isArray(body.items) ? body.items : [],
    contact: {
      name: body.contact?.name ?? "",
      phone: body.contact?.phone ?? "",
      email: body.contact?.email,
    },
    passengers: body.passengers,
    whiteLabelResort: body.whiteLabelResort,
    redeemPoints: typeof body.redeemPoints === "number" ? body.redeemPoints : 0,
    userId: user?.id,
    idempotencyKey,
  });

  if (!res.ok) {
    if (res.error === "item_not_bookable" || res.error === "use_booking_flow")
      return NextResponse.json({ error: res.error, notBookable: res.notBookable ?? [] }, { status: 409 });
    return NextResponse.json({ error: res.error }, { status: 400 });
  }
  return NextResponse.json({ order: redactOrderForGuest(res.order) }, { status: 201 });
}
