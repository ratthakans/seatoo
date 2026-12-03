import { NextRequest, NextResponse } from "next/server";
import { createPartnerLead, type LeadInput, listPartnerLeads, rateLimited } from "@seatoo/server/leads";
import { apiError, readJson, requireRole } from "@/lib/api";

/**
 * POST { resort, contact, email, role?, phone?, rooms?, intent: "info"|"call"|"loi", message?, website? }
 * Public (the /for-resorts form). `website` is a hidden honeypot — leave it empty.
 * → 201 { ok: true } · 400 resort_and_contact_required | invalid_email · 429 rate_limited
 */
export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (await rateLimited(ip)) return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  const body = await readJson<LeadInput>(req);
  if (!body) return NextResponse.json({ error: "invalid_json" }, { status: 400 });
  try {
    await createPartnerLead(body);
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (e) {
    return apiError(e);
  }
}

/** GET → all leads (admin). */
export async function GET(req: NextRequest) {
  const user = await requireRole(req, ["admin"]);
  if (user instanceof NextResponse) return user;
  return NextResponse.json({ leads: await listPartnerLeads() });
}
