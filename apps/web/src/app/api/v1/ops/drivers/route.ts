import { NextRequest, NextResponse } from "next/server";
import { listDrivers, upsertDriver, type UpsertDriverInput } from "@seatoo/server/auto-ops";
import { apiError, readJson, requireRole } from "@/lib/api";

/** GET / POST driver roster for HDY Gate 4 Auto-Dispatch (Master Edition v8.0). */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  return NextResponse.json({ drivers: await listDrivers() });
}

export async function POST(req: NextRequest) {
  const user = await requireRole(req, ["admin", "pier"]);
  if (user instanceof NextResponse) return user;
  const body = await readJson<UpsertDriverInput>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  try {
    const driver = await upsertDriver(body);
    return NextResponse.json({ driver }, { status: body.id ? 200 : 201 });
  } catch (e) {
    return apiError(e);
  }
}
