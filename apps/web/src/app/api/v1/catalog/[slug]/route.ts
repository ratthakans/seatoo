import { NextRequest, NextResponse } from "next/server";
import { findGuestCatalogItem } from "@seatoo/domain/marketplace";
import { withVerifiedRatings } from "@seatoo/server/reviews";

/**
 * GET /api/v1/catalog/:slug — Product page payload for Website & SEATOO App (guest view, R-24).
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const item = findGuestCatalogItem(slug); // R-24: unsigned stays 404, unsigned prices hidden
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const [rated] = await withVerifiedRatings([item]);
  return NextResponse.json({ item: rated });
}
