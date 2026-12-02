/**
 * Production Notification & OTP Adapters (ThaiBulkSMS + Resend Email).
 * Automatically activates when env vars are set; gracefully no-ops in local mode.
 */

const otpStore = new Map<string, { code: string; expiresAt: number }>();

function normalizeThaiPhone(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0") && digits.length === 10) return `66${digits.slice(1)}`;
  return digits;
}

export async function sendSmsAlert(phone: string, message: string): Promise<{ sent: boolean; provider: string }> {
  const apiKey = process.env.THAIBULKSMS_API_KEY;
  const apiSecret = process.env.THAIBULKSMS_API_SECRET;
  const sender = process.env.THAIBULKSMS_SENDER || "SEATOO";

  if (!apiKey || !apiSecret) {
    return { sent: false, provider: "unconfigured" };
  }

  try {
    const auth = Buffer.from(`${apiKey}:${apiSecret}`).toString("base64");
    const body = new URLSearchParams({
      msisdn: normalizeThaiPhone(phone),
      message,
      sender,
    });
    const res = await fetch("https://api-v2.thaibulksms.com/sms", {
      method: "POST",
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });
    return { sent: res.ok, provider: "thaibulksms" };
  } catch {
    return { sent: false, provider: "thaibulksms_error" };
  }
}

export async function sendBookingEmail(to: string | undefined, subject: string, html: string) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || "Seatoo Tickets <tickets@seatoo.co>";
  if (!apiKey || !to) return { sent: false, provider: "unconfigured" };

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    return { sent: res.ok, provider: "resend" };
  } catch {
    return { sent: false, provider: "resend_error" };
  }
}

export async function issueOtp(phone: string): Promise<{ mode: "live_sms" | "sandbox"; sent: boolean }> {
  const digits = phone.replace(/\D/g, "");
  const hasSms = Boolean(process.env.THAIBULKSMS_API_KEY && process.env.THAIBULKSMS_API_SECRET);

  if (!hasSms) {
    return { mode: "sandbox", sent: false };
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(digits, { code, expiresAt: Date.now() + 10 * 60 * 1000 });
  const res = await sendSmsAlert(digits, `Seatoo verification code: ${code} (valid for 10 mins)`);
  return { mode: "live_sms", sent: res.sent };
}

export function verifyOtpCode(phone: string, code: string): boolean {
  const digits = phone.replace(/\D/g, "");
  const hasSms = Boolean(process.env.THAIBULKSMS_API_KEY && process.env.THAIBULKSMS_API_SECRET);

  if (!hasSms) {
    return code === "123456";
  }

  const record = otpStore.get(digits);
  if (!record || Date.now() > record.expiresAt) return false;
  if (record.code !== code) return false;
  otpStore.delete(digits);
  return true;
}
