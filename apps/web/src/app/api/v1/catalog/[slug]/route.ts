import { NextRequest, NextResponse } from "next/server";
import { findCatalogItem } from "@seatoo/domain/marketplace";

/**
 * GET /api/v1/catalog/:slug — Full Product Detail Page (PDP) payload for Website & SEATOO App.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const item = findCatalogItem(slug);
  if (!item) return NextResponse.json({ error: "not_found" }, { status: 404 });
  return NextResponse.json({ item });
}
