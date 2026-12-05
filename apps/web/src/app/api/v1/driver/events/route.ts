import { NextRequest, NextResponse } from "next/server";
import { DRIVER_EVENTS, recordDriverEvent, verifyDriverMagicToken, type DriverEventKind } from "@seatoo/server/auto-ops";
import { apiError, readJson, requestUser } from "@/lib/api";

/**
 * POST { bookingCode?, event: "at_gate_4" | "picked_up" | "arrived_pier", magicToken? }
 * Works for either a signed-in driver/pier/admin OR a driver holding a 48h signed magic link from LINE.
 */
export async function POST(req: NextRequest) {
  const body = await readJson<{ bookingCode?: string; event?: string; magicToken?: string }>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  const event = body.event as DriverEventKind;
  if (!DRIVER_EVENTS.includes(event)) return NextResponse.json({ error: "invalid_dispatch_event" }, { status: 400 });

  let bookingCode = body.bookingCode?.trim().toUpperCase();
  let actor: string | null = null;

  if (body.magicToken) {
    const verified = verifyDriverMagicToken(body.magicToken);
    if (!verified) return NextResponse.json({ error: "invalid_magic_token" }, { status: 401 });
    bookingCode = verified.bookingCode;
    actor = verified.driverName;
  } else {
    const user = await requestUser(req);
    if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    if (!["driver", "pier", "admin"].includes(user.role)) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    actor = user.name;
  }

  if (!bookingCode) return NextResponse.json({ error: "not_found" }, { status: 404 });

  try {
    const r = await recordDriverEvent(bookingCode, event, actor);
    return NextResponse.json({
      ok: true,
      bookingCode: r.booking.code,
      status: r.booking.dispatch?.status ?? event,
      telemetry: r.booking.telemetry ?? {},
      pierWelcomeSent: r.pierWelcomeSent,
    });
  } catch (e) {
    return apiError(e);
  }
}
