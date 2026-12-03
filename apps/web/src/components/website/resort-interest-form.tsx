"use client";

import { useState } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { Field, Input, Select } from "@/components/shared/ui";
import { PARTNER_EMAIL } from "@/components/website/marketing";

type FieldKey = "resort" | "contact" | "email";
type Status = "idle" | "sending" | "done";

const EMPTY = {
  resort: "",
  contact: "",
  role: "",
  email: "",
  phone: "",
  rooms: "",
  intent: "info",
  message: "",
  /** Honeypot — hidden from people, always empty for humans. */
  website: "",
};

/**
 * Resort interest / LOI form → `POST /api/v1/partner-leads` (see docs/pm/CONTRACTS.md).
 * 201 → thank-you state · 400 → field errors · 429 → try again later.
 */
export function ResortInterestForm({ doneNote }: { doneNote?: string } = {}) {
  const { t } = useT();
  const [form, setForm] = useState(EMPTY);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({});
  const [error, setError] = useState("");
  const [status, setStatus] = useState<Status>("idle");

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, [k]: value }));
    if (k in fieldErrors) setFieldErrors((fe) => ({ ...fe, [k]: undefined }));
  };

  const msg = {
    resort: t("กรุณากรอกชื่อรีสอร์ต", "Please enter the resort name."),
    contact: t("กรุณากรอกชื่อผู้ติดต่อ", "Please enter your name."),
    email: t("กรุณากรอกอีเมลที่ถูกต้อง", "Please enter a valid email address."),
  };

  function validate() {
    const fe: Partial<Record<FieldKey, string>> = {};
    if (!form.resort.trim()) fe.resort = msg.resort;
    if (!form.contact.trim()) fe.contact = msg.contact;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) fe.email = msg.email;
    return fe;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (status === "sending") return;
    const fe = validate();
    setFieldErrors(fe);
    setError("");
    if (Object.keys(fe).length) return;

    setStatus("sending");
    let res: Response;
    try {
      res = await fetch("/api/v1/partner-leads", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
    } catch {
      setStatus("idle");
      setError(t("เชื่อมต่อไม่ได้ กรุณาตรวจสอบอินเทอร์เน็ตแล้วลองใหม่", "Connection problem. Check your internet and try again."));
      return;
    }

    if (res.ok) {
      setStatus("done");
      return;
    }
    setStatus("idle");
    const code = ((await res.json().catch(() => ({}))) as { error?: string }).error;
    if (res.status === 429) {
      setError(
        t(
          `ส่งข้อมูลบ่อยเกินไป กรุณาลองใหม่อีกครั้งในภายหลัง หรืออีเมลถึง ${PARTNER_EMAIL}`,
          `Too many submissions. Please try again later, or email ${PARTNER_EMAIL}.`,
        ),
      );
    } else if (code === "resort_and_contact_required") {
      setFieldErrors({
        resort: form.resort.trim() ? undefined : msg.resort,
        contact: form.contact.trim() ? undefined : msg.contact,
      });
      setError(t("กรุณากรอกชื่อรีสอร์ตและชื่อผู้ติดต่อ", "Please fill in the resort name and your name."));
    } else if (code === "invalid_email") {
      setFieldErrors({ email: msg.email });
    } else {
      setError(
        t(`เกิดข้อผิดพลาด กรุณาลองใหม่ หรืออีเมลถึง ${PARTNER_EMAIL}`, `Something went wrong. Please try again, or email ${PARTNER_EMAIL}.`),
      );
    }
  }

  if (status === "done") {
    return (
      <div className="space-y-3 rounded-3xl border border-[#e7e2d8] bg-white p-6 sm:p-8" role="status">
        <CheckCircle2 className="h-8 w-8 text-brand-600" />
        <h3 className="text-xl font-bold text-neutral-900">{t("ขอบคุณครับ/ค่ะ — ได้รับข้อมูลแล้ว", "Thank you — we've got your details")}</h3>
        <p className="text-sm leading-relaxed text-neutral-600">
          {t(`ทีม SEATOO จะติดต่อกลับทาง ${form.email} เร็ว ๆ นี้`, `The SEATOO team will get back to you at ${form.email} soon.`)}
        </p>
        {doneNote && <p className="text-sm leading-relaxed text-neutral-600">{doneNote}</p>}
      </div>
    );
  }

  const sending = status === "sending";

  return (
    <form onSubmit={onSubmit} className="relative space-y-4 rounded-3xl border border-[#e7e2d8] bg-white p-6 sm:p-8" noValidate>
      {/* Honeypot: visually hidden, skipped by keyboard and screen readers. Bots that fill it are ignored server-side. */}
      <div aria-hidden="true" className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
        </label>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("ชื่อรีสอร์ต *", "Resort name *")} error={fieldErrors.resort}>
          <Input
            value={form.resort}
            onChange={set("resort")}
            autoComplete="organization"
            maxLength={120}
            aria-invalid={!!fieldErrors.resort}
          />
        </Field>
        <Field label={t("จำนวนห้อง", "Number of rooms")}>
          <Input value={form.rooms} onChange={set("rooms")} inputMode="numeric" maxLength={5} />
        </Field>
        <Field label={t("ชื่อผู้ติดต่อ *", "Your name *")} error={fieldErrors.contact}>
          <Input value={form.contact} onChange={set("contact")} autoComplete="name" maxLength={120} aria-invalid={!!fieldErrors.contact} />
        </Field>
        <Field label={t("ตำแหน่ง", "Role")}>
          <Input value={form.role} onChange={set("role")} placeholder={t("เจ้าของ / ผู้จัดการ", "Owner / GM")} maxLength={80} />
        </Field>
        <Field label={t("อีเมล *", "Email *")} error={fieldErrors.email}>
          <Input
            type="email"
            value={form.email}
            onChange={set("email")}
            autoComplete="email"
            maxLength={160}
            aria-invalid={!!fieldErrors.email}
          />
        </Field>
        <Field label={t("โทร / WhatsApp", "Phone / WhatsApp")}>
          <Input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" maxLength={40} />
        </Field>
      </div>
      <Field label={t("สนใจแบบไหน", "What would you like?")}>
        <Select value={form.intent} onChange={set("intent")}>
          <option value="info">{t("ขอข้อมูลเพิ่มเติม", "Send me more information")}</option>
          <option value="call">{t("อยากคุยทางโทรศัพท์", "I'd like a call")}</option>
          <option value="loi">
            {t("พร้อมลงนามหนังสือแสดงเจตจำนง (LOI) สำหรับช่วงทดลอง", "Ready to sign a Letter of Intent for the pilot")}
          </option>
        </Select>
      </Field>
      <Field label={t("ข้อความ", "Message")}>
        <textarea
          value={form.message}
          onChange={set("message")}
          rows={4}
          maxLength={2000}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
        />
      </Field>

      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={sending}
        className="inline-flex h-12 items-center gap-2 rounded-full bg-coral-500 px-6 text-sm font-semibold text-white transition hover:bg-coral-600 disabled:opacity-60"
      >
        {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
        {sending ? t("กำลังส่ง…", "Sending…") : t("ส่งข้อมูล", "Send")}
      </button>

      <p className="text-xs leading-relaxed text-neutral-500">
        {t(
          "เราจะเก็บข้อมูลที่คุณกรอกไว้เพื่อใช้ติดต่อกลับเรื่องการเป็นพาร์ทเนอร์เท่านั้น",
          "We store the details you enter only to contact you about a partnership.",
        )}{" "}
        <Link href="/privacy" className="underline underline-offset-2">
          {t("นโยบายความเป็นส่วนตัว", "Privacy policy")}
        </Link>
      </p>
    </form>
  );
}
