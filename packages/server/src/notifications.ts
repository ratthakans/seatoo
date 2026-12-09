/**
 * Production Notification & OTP Adapters (ThaiBulkSMS + Resend Email).
 * Automatically activates when env vars are set; gracefully no-ops in local mode.
 */
import { timingSafeEqual } from "crypto";
import { canonicalPhone } from "@seatoo/domain/phone";
import { kvUpdate } from "./db";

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

/**
 * True when login codes are not really sent (no SMS keys) and 123456 is accepted.
 * On production, sandbox codes may only sign in guests (travelers) — never staff (R-2).
 */
export function otpIsSandbox() {
  return !smsConfigured() && otpSandboxAllowed();
}

export function sandboxStaffLoginBlocked(role: string) {
  return otpIsSandbox() && role !== "traveler" && process.env.VERCEL_ENV === "production";
}

function smsConfigured() {
  return Boolean(process.env.THAIBULKSMS_API_KEY && process.env.THAIBULKSMS_API_SECRET);
}

// Brute-force limits, shared by every server instance through the database (P-17).
const ISSUE_WINDOW_MS = 10 * 60 * 1000;
const OTP_TTL_MS = 10 * 60 * 1000;
const MAX_ISSUES_PER_WINDOW = 3;
const MAX_VERIFY_ATTEMPTS = 5;

/** One record per phone: when codes were sent, the current code and wrong tries. */
interface OtpState {
  issued: number[];
  code?: string;
  codeExpiresAt?: number;
  attempts: number;
}

function sameCode(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export type OtpIssueResult = { mode: "live_sms" | "sandbox" | "unavailable" | "rate_limited"; sent: boolean };

export async function issueOtp(phone: string): Promise<OtpIssueResult> {
  const digits = canonicalPhone(phone);
  const now = Date.now();
  const live = smsConfigured();
  const code = live ? String(Math.floor(100000 + Math.random() * 900000)) : undefined;
  const allowed = await kvUpdate<OtpState, boolean>(`otp:${digits}`, (cur) => {
    const issued = (cur?.issued ?? []).filter((t) => now - t < ISSUE_WINDOW_MS);
    if (issued.length >= MAX_ISSUES_PER_WINDOW) return { next: cur, ttlMs: ISSUE_WINDOW_MS, result: false };
    issued.push(now);
    // a new code resets the wrong-try counter
    return {
      next: { issued, code, codeExpiresAt: code ? now + OTP_TTL_MS : undefined, attempts: 0 },
      ttlMs: ISSUE_WINDOW_MS,
      result: true,
    };
  });
  if (!allowed) return { mode: "rate_limited", sent: false };

  if (!live || !code) {
    return otpSandboxAllowed() ? { mode: "sandbox", sent: false } : { mode: "unavailable", sent: false };
  }

  const res = await sendSmsAlert(digits, `Seatoo verification code: ${code} (valid for 10 mins)`);
  return { mode: "live_sms", sent: res.sent };
}

export function verifyOtpCode(phone: string, code: string): Promise<boolean> {
  const digits = canonicalPhone(phone);
  const now = Date.now();
  const live = smsConfigured();
  return kvUpdate<OtpState, boolean>(`otp:${digits}`, (cur) => {
    const state: OtpState = cur ?? { issued: [], attempts: 0 };
    if (state.attempts >= MAX_VERIFY_ATTEMPTS) return { next: state, ttlMs: ISSUE_WINDOW_MS, result: false };
    const ok = live
      ? Boolean(state.code && state.codeExpiresAt && now <= state.codeExpiresAt && sameCode(state.code, String(code)))
      : otpSandboxAllowed() && code === "123456";
    if (ok) return { next: { issued: state.issued, attempts: 0 }, ttlMs: ISSUE_WINDOW_MS, result: true }; // code used up
    return { next: { ...state, attempts: state.attempts + 1 }, ttlMs: ISSUE_WINDOW_MS, result: false };
  });
}
