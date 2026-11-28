import { NextRequest, NextResponse } from "next/server";

/**
 * Creates a live Omise (Opn Payments) PromptPay QR charge when OMISE_SECRET_KEY is configured.
 * Gracefully returns { provider: "local" } when unconfigured so local checkout falls back smoothly.
 */
export async function POST(req: NextRequest) {
  const { tripCode, amountThb } = await req.json();
  if (!tripCode || !amountThb || Number(amountThb) <= 0) {
    return NextResponse.json({ error: "invalid_payload" }, { status: 400 });
  }

  const secretKey = process.env.OMISE_SECRET_KEY;
  if (!secretKey) {
    return NextResponse.json({ provider: "local", qrImageUrl: null });
  }

  try {
    const auth = Buffer.from(`${secretKey}:`).toString("base64");
    const satang = Math.round(Number(amountThb) * 100);

    // 1. Create PromptPay source
    const srcRes = await fetch("https://api.omise.co/sources", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        type: "promptpay",
        amount: String(satang),
        currency: "THB",
      }).toString(),
    });
    const srcData = await srcRes.json();
    if (!srcRes.ok || !srcData.id) {
      return NextResponse.json({ provider: "local", qrImageUrl: null });
    }

    // 2. Create Charge attached to PromptPay source
    const chgRes = await fetch("https://api.omise.co/charges", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({
        amount: String(satang),
        currency: "THB",
        source: srcData.id,
        description: `Seatoo Booking ${tripCode}`,
        "metadata[tripCode]": String(tripCode),
      }).toString(),
    });
    const chgData = await chgRes.json();
    const qrImageUrl = chgData?.source?.scannable_code?.image?.download_uri ?? null;

    return NextResponse.json({
      provider: "omise",
      chargeId: chgData.id ?? null,
      qrImageUrl,
    });
  } catch {
    return NextResponse.json({ provider: "local", qrImageUrl: null });
  }
}
