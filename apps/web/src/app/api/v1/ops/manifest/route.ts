import { NextRequest, NextResponse } from "next/server";
import { manifest, manifestCsv } from "@seatoo/server/bookings";
import { requireRole } from "@/lib/api";

/**
 * GET ?date=YYYY-MM-DD&boat=13:30&format=csv → Marine Department passenger manifest.
 * Contains FULL passport/ID numbers: admin and pier (Host) only, never cached.
 */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const date = req.nextUrl.searchParams.get("date") || "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NextResponse.json({ error: "date_required" }, { status: 400 });
  const boat = req.nextUrl.searchParams.get("boat") || undefined;
  const rows = await manifest(date, boat);
  const headers = { "Cache-Control": "no-store" };
  if (req.nextUrl.searchParams.get("format") === "csv") {
    return new NextResponse(manifestCsv(rows), {
      headers: {
        ...headers,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="seatoo-manifest-${date}${boat ? "-" + boat.replace(":", "") : ""}.csv"`,
      },
    });
  }
  return NextResponse.json({ date, boat: boat ?? null, rows, pax: rows.length }, { headers });
}
