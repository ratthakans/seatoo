import { NextRequest, NextResponse } from "next/server";
import { listGuaranteeCases } from "@seatoo/server/bookings";
import { readDb } from "@seatoo/server/db";
import { requireRole } from "@/lib/api";

/** GET ?all=1 → guarantee cases (open only by default) with their bookings. Admin / pier (Host). */
export async function GET(req: NextRequest) {
  const user = requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const all = req.nextUrl.searchParams.get("all") === "1";
  const bookings = readDb().bookings;
  const cases = listGuaranteeCases(!all).map((c) => ({ ...c, booking: bookings.find((b) => b.code === c.bookingCode) ?? null }));
  return NextResponse.json({ cases });
}
