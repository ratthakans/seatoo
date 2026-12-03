/**
 * Production Notification & OTP Adapters (ThaiBulkSMS + Resend Email).
 * Automatically activates when env vars are set; gracefully no-ops in local mode.
 */
import { canonicalPhone } from "@seatoo/domain/phone";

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

/**
 * Sandbox OTP (fixed code 123456) is only allowed outside production, or on a staging
 * deployment that sets OTP_SANDBOX=1. In production without SMS, login is disabled —
 * never fall back to a guessable code there.
 */
export function otpSandboxAllowed() {
  return process.env.NODE_ENV !== "production" || process.env.OTP_SANDBOX === "1";
}

function smsConfigured() {
  return Boolean(process.env.THAIBULKSMS_API_KEY && process.env.THAIBULKSMS_API_SECRET);
}

// Brute-force limits (per process; move to the database with P-16).
const ISSUE_WINDOW_MS = 10 * 60 * 1000;
const MAX_ISSUES_PER_WINDOW = 3;
const MAX_VERIFY_ATTEMPTS = 5;
const issueLog = new Map<string, number[]>();
const verifyAttempts = new Map<string, { count: number; resetAt: number }>();

export type OtpIssueResult = { mode: "live_sms" | "sandbox" | "unavailable" | "rate_limited"; sent: boolean };

export async function issueOtp(phone: string): Promise<OtpIssueResult> {
  const digits = canonicalPhone(phone);
  const now = Date.now();
  const recent = (issueLog.get(digits) ?? []).filter((t) => now - t < ISSUE_WINDOW_MS);
  if (recent.length >= MAX_ISSUES_PER_WINDOW) return { mode: "rate_limited", sent: false };
  recent.push(now);
  issueLog.set(digits, recent);
  verifyAttempts.delete(digits);

  if (!smsConfigured()) {
    return otpSandboxAllowed() ? { mode: "sandbox", sent: false } : { mode: "unavailable", sent: false };
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  otpStore.set(digits, { code, expiresAt: Date.now() + 10 * 60 * 1000 });
  const res = await sendSmsAlert(digits, `Seatoo verification code: ${code} (valid for 10 mins)`);
  return { mode: "live_sms", sent: res.sent };
}

export function verifyOtpCode(phone: string, code: string): boolean {
  const digits = canonicalPhone(phone);
  const now = Date.now();
  const a = verifyAttempts.get(digits);
  const attempts = a && a.resetAt > now ? a : { count: 0, resetAt: now + ISSUE_WINDOW_MS };
  if (attempts.count >= MAX_VERIFY_ATTEMPTS) return false;
  attempts.count++;
  verifyAttempts.set(digits, attempts);

  if (!smsConfigured()) {
    const ok = otpSandboxAllowed() && code === "123456";
    if (ok) verifyAttempts.delete(digits);
    return ok;
  }

  const record = otpStore.get(digits);
  if (!record || Date.now() > record.expiresAt) return false;
  if (record.code !== code) return false;
  otpStore.delete(digits);
  verifyAttempts.delete(digits);
  return true;
}
