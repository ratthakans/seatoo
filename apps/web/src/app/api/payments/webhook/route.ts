import { NextRequest, NextResponse } from "next/server";
import { payTrip } from "@seatoo/server/db";

/**
 * Omise / Opn Payments Webhook handler.
 * Automatically confirms bookings when PromptPay / Card charge succeeds.
 */
export async function POST(req: NextRequest) {
  try {
    const event = await req.json();
    if (event?.key === "charge.complete" && event?.data?.status === "successful") {
      const tripCode = String(event?.data?.metadata?.tripCode || "").toUpperCase();
      const method = event?.data?.source?.type === "promptpay" ? "promptpay" : "card";
      if (tripCode) {
        payTrip(tripCode, method);
      }
    }
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "invalid_webhook" }, { status: 400 });
  }
}
