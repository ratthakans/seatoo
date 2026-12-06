import { NextRequest, NextResponse } from "next/server";
import { buildResortIcalFeed } from "@seatoo/server/reviews";

/**
 * GET /api/v1/ical/[resort] — RFC 5545 `.ics` calendar feed of confirmed SEATOO Stay bookings
 * for Cloudbeds, SiteMinder, Little Hotelier & Booking.com Channel Manager sync.
 */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ resort: string }> }) {
  const { resort } = await ctx.params;
  const slug = resort
    .replace(/\.ics$/i, "")
    .trim()
    .toLowerCase();
  if (!slug || !/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json({ error: "invalid_resort" }, { status: 400 });
  }
  const ics = await buildResortIcalFeed(slug);
  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `inline; filename="seatoo-${slug}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
