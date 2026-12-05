import { NextRequest, NextResponse } from "next/server";
import { joinWaitlist, waitlistRateLimited, type WaitlistInput } from "@seatoo/server/waitlist";
import { apiError, readJson } from "@/lib/api";

/**
 * POST { route, name?, phone?, email?, lang?, consent: true, source?, website } — "tell me when this
 * island opens" (I-2). Public. `website` is a hidden honeypot — leave it empty.
 * → 201 { ok: true } · 400 unknown_route | consent_required | contact_required · 409 route_is_live · 429 rate_limited
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (await waitlistRateLimited(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const body = await readJson<WaitlistInput>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  try {
    await joinWaitlist(body);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}
