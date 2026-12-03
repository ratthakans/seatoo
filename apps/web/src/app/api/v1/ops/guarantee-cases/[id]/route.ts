import { NextRequest, NextResponse } from "next/server";
import { allowedNextStatuses, OVERNIGHT_CAP_PER_ROOM } from "@seatoo/domain/guarantee";
import { type CaseUpdate, updateGuaranteeCase } from "@seatoo/server/bookings";
import { apiError, readJson, requireRole } from "@/lib/api";

/**
 * PATCH { status, note?, newBoat?, newBoatDate?, overnight?: { partnerName, rooms, costPerRoom }, extraCost? }
 * rebooked → newBoat + newBoatDate required
 * overnight_provided → overnight (costPerRoom ≤ 1,500) + newBoat + newBoatDate required
 * Errors: case_not_found (404) | invalid_transition (409) | overnight_over_cap | *_required
 */
export async function PATCH(req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const { id } = await ctx.params;
  const body = await readJson<Omit<CaseUpdate, "by">>(req);
  if (!body?.status) return NextResponse.json({ error: "status_required" }, { status: 400 });
  if (body.extraCost !== undefined && user.role !== "admin") return NextResponse.json({ error: "forbidden_extra_cost" }, { status: 403 });
  try {
    const c = await updateGuaranteeCase(id, { ...body, by: user.name });
    return NextResponse.json({ case: c, next: allowedNextStatuses(c.status), overnightCapPerRoom: OVERNIGHT_CAP_PER_ROOM });
  } catch (e) {
    return apiError(e);
  }
}
