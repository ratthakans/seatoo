import { NextRequest, NextResponse } from "next/server";
import { listStaff, setUserRole, type StaffInput } from "@seatoo/server/accounts";
import { apiError, readJson, requireRole } from "@/lib/api";

/** GET → { staff: User[] } — everyone with partner or staff access (admin). */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  return NextResponse.json({ staff: await listStaff() });
}

/**
 * POST { phone, name?, role: "pier"|"driver"|"resort"|"traveler", resortSlug? } (admin)
 * Creates the account if needed and sets its role; `traveler` removes partner access.
 * → 200 { user } · 400 invalid_phone | invalid_role | invalid_resort_slug · 409 cannot_change_admin
 */
export async function POST(req: NextRequest) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  const body = await readJson<StaffInput>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  try {
    return NextResponse.json({ user: await setUserRole(body) });
  } catch (e) {
    return apiError(e);
  }
}
