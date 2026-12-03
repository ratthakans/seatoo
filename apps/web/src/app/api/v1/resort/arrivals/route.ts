import { NextRequest, NextResponse } from "next/server";
import { bookingsForResort } from "@seatoo/server/bookings";
import { readDb } from "@seatoo/server/db";
import { requireRole } from "@/lib/api";

/**
 * GET → upcoming guests booked through this resort's link, for Arrival Sync and commission.
 * Resort users see only their own resort (user.resortSlug); admin may pass ?resort=slug.
 */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["resort", "admin"]);
  if (user instanceof NextResponse) return user;
  const slug = user.role === "admin" ? req.nextUrl.searchParams.get("resort") || "" : user.resortSlug || "";
  if (!slug) return NextResponse.json({ error: "resort_not_linked" }, { status: 400 });
  const cases = (await readDb()).guaranteeCases;
  const arrivals = (await bookingsForResort(slug)).map((b) => {
    const c = cases.find((x) => x.id === b.guaranteeCaseId);
    return {
      code: b.code,
      status: b.status,
      guest: b.contact.name,
      pax: b.quote.pax,
      date: b.date,
      flight: b.flight,
      boat: c?.newBoat ?? b.boat,
      boatDate: c?.newBoatDate ?? b.date,
      returnDate: b.returnDate,
      guarantee: c ? c.status : null,
      commission: b.status === "confirmed" || b.status === "completed" ? b.quote.resortCommission : 0,
    };
  });
  const commissionTotal = arrivals.reduce((s, a) => s + a.commission, 0);
  return NextResponse.json({ resort: slug, arrivals, commissionTotal });
}
