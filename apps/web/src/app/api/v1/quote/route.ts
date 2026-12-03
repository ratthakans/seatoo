import { NextRequest, NextResponse } from "next/server";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { quoteConcierge } from "@seatoo/server/quote";
import { findStay } from "@seatoo/domain/catalog";

/** GET ?pax=2&resort=idyllic-concept → price for guests (internal cost fields stripped). */
export async function GET(req: NextRequest) {
  const pax = Number(req.nextUrl.searchParams.get("pax") || 1);
  if (!Number.isFinite(pax) || pax < 1) return NextResponse.json({ error: "invalid_pax" }, { status: 400 });
  const resort = req.nextUrl.searchParams.get("resort");
  const source = resort && findStay(resort) ? ({ type: "resort", resortSlug: resort } as const) : ({ type: "direct" } as const);
  const q = quoteConcierge(pax, source);
  return NextResponse.json({
    product: { id: CONCIERGE.id, name: CONCIERGE.name, included: CONCIERGE.included, priceUsdDisplay: CONCIERGE.priceUsdDisplay },
    pax: q.pax,
    pricePerPerson: q.pricePerPerson,
    total: q.total,
    parkFeeDueOnSite: q.parkFeeDueOnSite,
  });
}
