"use client";

import { useState } from "react";
import { Mail } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { Field, Input, Select } from "@/components/shared/ui";
import { PARTNER_EMAIL } from "@/components/website/marketing";

/**
 * Resort interest / LOI form.
 *
 * PLACEHOLDER: there is no backend yet. Submitting opens the visitor's email
 * app with a pre-filled message to PARTNER_EMAIL. Swap `onSubmit` for a
 * `POST /api/partner-leads` call once the PM adds that route (see W-1 report).
 */
export function ResortInterestForm() {
  const { t } = useT();
  const [form, setForm] = useState({
    resort: "",
    contact: "",
    role: "",
    email: "",
    phone: "",
    rooms: "",
    intent: "info",
    message: "",
  });
  const [error, setError] = useState("");
  const [opened, setOpened] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!form.resort.trim() || !form.contact.trim() || !form.email.trim()) {
      setError(t("กรุณากรอกชื่อรีสอร์ต ชื่อผู้ติดต่อ และอีเมล", "Please fill in resort name, contact name and email."));
      return;
    }
    setError("");
    const intentLabel =
      form.intent === "loi"
        ? "Ready to sign a Letter of Intent (pilot)"
        : form.intent === "call"
        ? "Would like a call"
        : "Send more information";
    const body = [
      `Resort: ${form.resort}`,
      `Contact: ${form.contact}${form.role ? ` (${form.role})` : ""}`,
      `Email: ${form.email}`,
      `Phone / WhatsApp: ${form.phone || "-"}`,
      `Rooms: ${form.rooms || "-"}`,
      `Interest: ${intentLabel}`,
      "",
      form.message,
    ].join("\n");
    const subject = `SEATOO resort partnership — ${form.resort}`;
    window.location.href = `mailto:${PARTNER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    setOpened(true);
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-3xl border border-[#e7e2d8] bg-white p-6 sm:p-8" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("ชื่อรีสอร์ต *", "Resort name *")}>
          <Input value={form.resort} onChange={set("resort")} autoComplete="organization" />
        </Field>
        <Field label={t("จำนวนห้อง", "Number of rooms")}>
          <Input value={form.rooms} onChange={set("rooms")} inputMode="numeric" />
        </Field>
        <Field label={t("ชื่อผู้ติดต่อ *", "Your name *")}>
          <Input value={form.contact} onChange={set("contact")} autoComplete="name" />
        </Field>
        <Field label={t("ตำแหน่ง", "Role")}>
          <Input value={form.role} onChange={set("role")} placeholder={t("เจ้าของ / ผู้จัดการ", "Owner / GM")} />
        </Field>
        <Field label={t("อีเมล *", "Email *")}>
          <Input type="email" value={form.email} onChange={set("email")} autoComplete="email" />
        </Field>
        <Field label={t("โทร / WhatsApp", "Phone / WhatsApp")}>
          <Input type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" />
        </Field>
      </div>
      <Field label={t("สนใจแบบไหน", "What would you like?")}>
        <Select value={form.intent} onChange={set("intent")}>
          <option value="info">{t("ขอข้อมูลเพิ่มเติม", "Send me more information")}</option>
          <option value="call">{t("อยากคุยทางโทรศัพท์", "I'd like a call")}</option>
          <option value="loi">{t("พร้อมลงนามหนังสือแสดงเจตจำนง (LOI) สำหรับช่วงทดลอง", "Ready to sign a Letter of Intent for the pilot")}</option>
        </Select>
      </Field>
      <Field label={t("ข้อความ", "Message")}>
        <textarea
          value={form.message}
          onChange={set("message")}
          rows={4}
          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100"
        />
      </Field>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        className="inline-flex h-12 items-center gap-2 rounded-full bg-coral-500 px-6 text-sm font-semibold text-white transition hover:bg-coral-600"
      >
        <Mail className="h-4 w-4" />
        {t("ส่งทางอีเมล", "Send by email")}
      </button>

      <p className="text-xs leading-relaxed text-neutral-500">
        {opened
          ? t(
              `ถ้าแอปอีเมลไม่เปิด ส่งข้อมูลมาที่ ${PARTNER_EMAIL} ได้โดยตรง`,
              `If your email app didn't open, write to ${PARTNER_EMAIL} directly.`
            )
          : t(
              `ฟอร์มนี้จะเปิดแอปอีเมลของคุณพร้อมข้อความที่กรอกไว้ถึง ${PARTNER_EMAIL} — ยังไม่มีการบันทึกข้อมูลบนเว็บไซต์`,
              `This form opens your email app with a pre-filled message to ${PARTNER_EMAIL} — nothing is stored on this website yet.`
            )}
      </p>
    </form>
  );
}
