"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { errorText, label } from "@seatoo/design-tokens";
import type { User } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Field, Input } from "@/components/shared/ui";
import { afterSignIn } from "./navigation";

/**
 * Phone + SMS code sign-in for every role on the web (S-3 / W-3).
 * Uses /api/v1/auth — the same login the SEATOO App and Partner App use.
 * `mode="register"`: same flow, but asks the guest's name up front (first sign-in with a new phone creates the account).
 */
export function LoginForm({ next, mode = "login" }: { next?: string; mode?: "login" | "register" }) {
  const { t, lang } = useT();
  const toast = useToast();
  const router = useRouter();
  const register = mode === "register";

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [sandbox, setSandbox] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function post(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
    try {
      const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      return { ok: r.ok, data: (await r.json().catch(() => ({}))) as Record<string, unknown> };
    } catch {
      return { ok: false, data: { error: "network" } };
    }
  }

  async function sendCode(e?: { preventDefault(): void }) {
    e?.preventDefault();
    if (register && !name.trim()) {
      setErr(t("กรุณากรอกชื่อของคุณ", "Please enter your name"));
      return;
    }
    if (phone.replace(/\D/g, "").length < 9) {
      setErr(errorText("invalid_phone", lang));
      return;
    }
    setErr(null);
    setLoading(true);
    const { ok, data } = await post("/api/v1/auth/otp", { phone });
    setLoading(false);
    if (!ok) {
      setErr(errorText(data.error as string | undefined, lang));
      return;
    }
    setSandbox(data.mode === "sandbox");
    setOtp("");
    setStep("otp");
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    if (!/^\d{6}$/.test(otp)) {
      setErr(errorText("invalid_otp", lang));
      return;
    }
    setErr(null);
    setLoading(true);
    const { ok, data } = await post("/api/v1/auth/verify", { phone, otp, name: name.trim() || undefined, client: "web" });
    const user = data.user as User | undefined;
    if (!ok || !user) {
      setLoading(false);
      setErr(errorText(data.error as string | undefined, lang));
      return;
    }
    toast("success", t(`ยินดีต้อนรับ ${user.name}`, `Welcome, ${user.name}`));
    router.replace(afterSignIn(next, user.role));
    router.refresh();
  }

  if (step === "phone")
    return (
      <form onSubmit={sendCode} className="space-y-4" noValidate>
        {register && (
          <Field label={t("ชื่อ–นามสกุล", "Full name")}>
            <Input name="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} autoFocus />
          </Field>
        )}
        <Field label={t("เบอร์โทรศัพท์มือถือ", "Mobile number")} hint={t("เราจะส่งรหัส 6 หลักทาง SMS", "We'll text you a 6-digit code")}>
          <Input
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="081-234-5678"
            autoFocus={!register}
          />
        </Field>
        {err && (
          <p className="text-sm text-[var(--st-danger)]" role="alert">
            {err}
          </p>
        )}
        <Button type="submit" block loading={loading}>
          {label("action.send_code", lang)}
        </Button>
      </form>
    );

  return (
    <form onSubmit={verify} className="space-y-4" noValidate>
      <p className="text-sm text-slate-600">
        {t("กรอกรหัสที่ส่งไปยัง", "Enter the code we sent to")} <span className="font-semibold text-slate-900">{phone}</span>
      </p>
      <Field
        label={t("รหัส 6 หลัก", "6-digit code")}
        hint={sandbox ? t("โหมดทดสอบ: ใช้รหัส 123456", "Test mode: use 123456") : undefined}
        error={err ?? undefined}
      >
        <Input
          name="otp"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="text-center text-lg font-semibold tracking-[0.35em] tabular"
          autoFocus
        />
      </Field>
      {!register && (
        <Field label={t("ชื่อของคุณ (เฉพาะบัญชีใหม่)", "Your name (new accounts only)")}>
          <Input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" maxLength={80} />
        </Field>
      )}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setErr(null);
            setStep("phone");
          }}
        >
          {label("action.back", lang)}
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          {register ? t("สร้างบัญชี", "Create account") : label("action.sign_in", lang)}
        </Button>
      </div>
      <p className="text-xs text-slate-500">
        {t("ไม่ได้รับรหัส?", "Didn't get a code?")}{" "}
        <button type="button" className="font-medium text-brand-800 underline" onClick={() => sendCode()} disabled={loading}>
          {t("ส่งอีกครั้ง", "Send again")}
        </button>
      </p>
    </form>
  );
}

/** Small "Already have an account? / New here?" footer shared by /login and /register. */
export function AuthSwitch({ mode, next }: { mode: "login" | "register"; next?: string }) {
  const { t, lang } = useT();
  const q = next ? `?next=${encodeURIComponent(next)}` : "";
  return mode === "login" ? (
    <p className="text-center text-sm text-slate-600">
      {t("ยังไม่มีบัญชี?", "New to SEATOO?")}{" "}
      <Link href={`/register${q}`} className="font-semibold text-brand-800 underline underline-offset-2">
        {t("สมัครสมาชิก", "Create an account")}
      </Link>
    </p>
  ) : (
    <p className="text-center text-sm text-slate-600">
      {t("มีบัญชีอยู่แล้ว?", "Already have an account?")}{" "}
      <Link href={`/login${q}`} className="font-semibold text-brand-800 underline underline-offset-2">
        {label("action.sign_in", lang)}
      </Link>
    </p>
  );
}
