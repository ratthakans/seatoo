import { NextRequest, NextResponse } from "next/server";
import { type LeadUpdate, updatePartnerLead } from "@seatoo/server/accounts";
import { apiError, readJson, requireRole } from "@/lib/api";

/**
 * PATCH { status: "new"|"contacted"|"closed"|"approved"|"rejected", resortSlug?, phone? } (admin)
 * Approving creates or upgrades the resort's login account (role `resort`).
 * → 200 { lead } · 400 invalid_status | phone_required | invalid_phone | invalid_resort_slug · 404 not_found · 409 cannot_change_admin
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  const body = await readJson<LeadUpdate>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  try {
    const lead = await updatePartnerLead((await params).id, body);
    return NextResponse.json({ lead });
  } catch (e) {
    return apiError(e);
  }
}
