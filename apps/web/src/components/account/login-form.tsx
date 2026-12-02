"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Field, Input } from "@/components/shared/ui";

/**
 * Phone + OTP sign-in for every role, on the web (S-3).
 * Uses /api/v1/auth — the same login the SEATOO App and Partner App use.
 * First sign-in with a new phone creates a guest account (that is the guest "register").
 */
export function LoginForm({ next }: { next?: string }) {
  const { t } = useT();
  const toast = useToast();
  const router = useRouter();

  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [sandbox, setSandbox] = useState(false);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function sendCode(e: React.FormEvent) {
    e.preventDefault();
    if (phone.replace(/\D/g, "").length < 9) {
      setErr(t("กรุณากรอกเบอร์โทรศัพท์ 9–10 หลัก", "Enter a 9–10 digit phone number"));
      return;
    }
    setErr(null);
    setLoading(true);
    try {
      const r = await fetch("/api/v1/auth/otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErr(
          d.error === "rate_limited"
            ? t("ขอรหัสบ่อยเกินไป ลองใหม่อีกครั้งภายหลัง", "Too many requests, try again later")
            : t("ส่งรหัสไม่สำเร็จ", "Could not send the code"),
        );
        return;
      }
      setSandbox(d.mode === "sandbox");
      setStep("otp");
    } finally {
      setLoading(false);
    }
  }

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp, name: name || undefined, client: "web" }),
      });
      const data = (await res.json().catch(() => ({}))) as { user?: User; error?: string };
      if (!res.ok || !data.user) {
        setErr(
          data.error === "invalid_otp"
            ? t("รหัสไม่ถูกต้อง", "Incorrect code")
            : t("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง", "Please enter a valid phone number"),
        );
        return;
      }
      toast("success", t(`ยินดีต้อนรับ, ${data.user.name}`, `Welcome, ${data.user.name}`));
      const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;
      router.push(safeNext ?? (data.user.role === "traveler" ? "/account" : "/dashboard"));
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  if (step === "phone")
    return (
      <form onSubmit={sendCode} className="space-y-4">
        <Field label={t("เบอร์โทรศัพท์", "Mobile number")} hint={t("ระบบจะส่งรหัส 6 หลักทาง SMS", "We'll text you a 6-digit code")}>
          <Input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="081-234-5678" autoFocus />
        </Field>
        {err && <p className="text-xs text-red-600">{err}</p>}
        <Button type="submit" block loading={loading}>
          {t("ส่งรหัส", "Send code")}
        </Button>
      </form>
    );

  return (
    <form onSubmit={verify} className="space-y-4">
      <p className="text-sm text-slate-600">{t(`กรอกรหัสที่ส่งไปยัง ${phone}`, `Enter the code sent to ${phone}`)}</p>
      <Field
        label={t("รหัส 6 หลัก", "6-digit code")}
        hint={sandbox ? t("โหมดทดสอบ: ใช้ 123456", "Test mode: use 123456") : undefined}
        error={err ?? undefined}
      >
        <Input
          value={otp}
          onChange={(e) => setOtp(e.target.value)}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          className="text-center text-lg font-semibold tracking-[0.35em] tabular"
          autoFocus
        />
      </Field>
      <Field label={t("ชื่อของคุณ (ถ้าเป็นบัญชีใหม่)", "Your name (new accounts)")}>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
      </Field>
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={() => setStep("phone")}>
          {t("ย้อนกลับ", "Back")}
        </Button>
        <Button type="submit" loading={loading} className="flex-1">
          {t("เข้าสู่ระบบ", "Sign in")}
        </Button>
      </div>
    </form>
  );
}
