import { NextRequest, NextResponse } from "next/server";
import { findCatalogItem } from "@seatoo/domain/marketplace";
import { withVerifiedRatings } from "@seatoo/server/reviews";

/**
 * GET /api/v1/catalog/:slug — Full Product Detail Page (PDP) payload for Website & SEATOO App.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const item = findCatalogItem(slug);
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const [rated] = await withVerifiedRatings([item]);
  return NextResponse.json({ item: rated });
}
