import { NextRequest, NextResponse } from "next/server";
import { confirmReturnBoat } from "@seatoo/server/returns";
import { opsCaseBooking } from "@seatoo/server/redact";
import { apiError, readJson, requireRole } from "@/lib/api";

/**
 * POST { returnBoat: "09:30" | "11:30" | "13:30" } → { booking } — a Host confirms (or sets) the return boat
 * after talking to the guest (P-18). Admin and pier. Records `returnConfirmed { at, by }`.
 */
export async function POST(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const { code } = await ctx.params;
  const body = await readJson<{ returnBoat?: unknown }>(req);
  try {
    const booking = await confirmReturnBoat(code, body?.returnBoat, user.name);
    return NextResponse.json({ booking: opsCaseBooking(booking, user.role === "admin" ? "admin" : "pier") });
  } catch (e) {
    return apiError(e);
  }
}
