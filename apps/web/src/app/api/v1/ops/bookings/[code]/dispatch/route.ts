import { NextRequest, NextResponse } from "next/server";
import { assignDispatch, type AssignDispatchInput } from "@seatoo/server/auto-ops";
import { opsCaseBooking } from "@seatoo/server/redact";
import { apiError, appUrl, readJson, requireRole } from "@/lib/api";

/** PATCH { driverId?, driverName?, vanPlate?, vanTime?, pickupPoint?, roomNumber?, notifyGuest? } */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const { code } = await ctx.params;
  const body = await readJson<AssignDispatchInput>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  try {
    const r = await assignDispatch(code, body, user.name);
    const magicUrl = `${appUrl(req)}/driver/run/${encodeURIComponent(r.magicToken)}`;
    return NextResponse.json({
      booking: opsCaseBooking(r.booking, user.role === "admin" ? "admin" : "pier"),
      magicToken: r.magicToken,
      magicUrl,
      notified: r.notified,
    });
  } catch (e) {
    return apiError(e);
  }
}
