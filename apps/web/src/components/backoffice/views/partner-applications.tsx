"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, CheckCircle2, KeyRound, Mail, Phone, RefreshCw } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { fmtDateTime } from "@seatoo/domain/format";
import type { PartnerLead } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, Field, Input, Modal } from "@/components/shared/ui";
import { apiErrorText, leadLabel, type LeadStatus } from "@/components/backoffice/status";
import { StatusBadge } from "@/components/backoffice/status-badge";
import { callApi } from "@/components/backoffice/views/api";
import { approveInputError, leadNextStatuses, normalizePhone, sortLeads, suggestResortSlug } from "@/components/backoffice/views/accounts";

const INTENT_LABEL: Record<PartnerLead["intent"], [string, string]> = {
  info: ["ขอข้อมูล", "Info pack"],
  call: ["ขอนัดคุย", "Wants a call"],
  loi: ["พร้อมเซ็น LOI", "Ready for LOI"],
};

/**
 * B-1 · Partner applications (admin). Resorts apply on the website (`POST /api/v1/partner-leads`);
 * ops moves them along with `PATCH /api/v1/partner-leads/{id}`. Approving creates the resort login.
 */
export function PartnerApplicationsPanel() {
  const { lang, t } = useT();
  const toast = useToast();
  const [leads, setLeads] = useState<PartnerLead[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [approving, setApproving] = useState<PartnerLead | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await callApi<{ leads: PartnerLead[] }>("/api/v1/partner-leads");
    setLoading(false);
    if (!r.ok) return setError(r.error);
    setError(null);
    setLeads(sortLeads(r.data.leads ?? []));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function setStatus(lead: PartnerLead, status: LeadStatus) {
    setBusy(lead.id);
    const r = await callApi<{ lead: PartnerLead }>(`/api/v1/partner-leads/${encodeURIComponent(lead.id)}`, {
      method: "PATCH",
      body: { status },
    });
    setBusy(null);
    if (!r.ok) return toast("error", apiErrorText(r.error, lang));
    toast("success", `${lead.resort} → ${leadLabel(status, lang)}`);
    load();
  }

  const open = (leads ?? []).filter((l) => l.status === "new" || l.status === "contacted").length;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Building2 className="h-4 w-4 text-brand-700" />
          {t("ใบสมัครพาร์ทเนอร์", "Partner applications")}
          {leads && (
            <Badge tone={open ? "coral" : "neutral"}>
              {open > 0 ? t(`รอตรวจ ${open} / ${leads.length}`, `${open} open / ${leads.length}`) : leads.length}
            </Badge>
          )}
        </h2>
        <Button size="sm" variant="ghost" loading={loading} onClick={load} aria-label={t("รีเฟรช", "Refresh")}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
      {error && <p className="text-sm text-red-700">{apiErrorText(error, lang)}</p>}
      {leads === null && !error ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : leads && leads.length === 0 ? (
        <Card className="p-5 text-sm text-slate-600">{t("ยังไม่มีรีสอร์ตสมัครเข้ามา", "No applications yet.")}</Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {leads?.map((l) => (
            <Card key={l.id} className="space-y-2 p-4 text-sm" data-testid="partner-application">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">{l.resort}</p>
                  <p className="text-xs text-slate-500">
                    {l.contact}
                    {l.role ? ` · ${l.role}` : ""}
                    {l.rooms ? ` · ${l.rooms} ${t("ห้อง", "rooms")}` : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-col items-end gap-1">
                  <StatusBadge kind="lead" status={l.status}>
                    {leadLabel(l.status, lang)}
                  </StatusBadge>
                  <Badge tone={l.intent === "loi" ? "success" : l.intent === "call" ? "brand" : "neutral"}>
                    {t(...INTENT_LABEL[l.intent])}
                  </Badge>
                </div>
              </div>
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <a href={`mailto:${l.email}`} className="inline-flex items-center gap-1 text-brand-700 underline">
                  <Mail className="h-3.5 w-3.5" /> {l.email}
                </a>
                {l.phone && (
                  <a href={`tel:${l.phone}`} className="inline-flex items-center gap-1 text-brand-700 underline">
                    <Phone className="h-3.5 w-3.5" /> {l.phone}
                  </a>
                )}
              </div>
              {l.message && <p className="whitespace-pre-line rounded-lg bg-slate-50 p-2 text-xs text-slate-700">{l.message}</p>}
              {l.status === "approved" && l.resortSlug && (
                <p className="flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2 py-1.5 text-xs text-emerald-800">
                  <KeyRound className="h-3.5 w-3.5" />
                  {t("มีบัญชีรีสอร์ตแล้ว", "Resort login active")} ·{" "}
                  <a href={`/r/${l.resortSlug}`} className="font-mono underline">
                    /r/{l.resortSlug}
                  </a>
                </p>
              )}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {leadNextStatuses(l.status).map((s) =>
                  s === "approved" ? (
                    <Button key={s} size="sm" disabled={busy !== null} onClick={() => setApproving(l)}>
                      <CheckCircle2 className="h-4 w-4" />
                      {t("อนุมัติ", "Approve")}
                    </Button>
                  ) : (
                    <Button
                      key={s}
                      size="sm"
                      variant="outline"
                      loading={busy === l.id}
                      disabled={busy !== null}
                      onClick={() => setStatus(l, s)}
                    >
                      {t("เปลี่ยนเป็น", "Mark")} “{leadLabel(s, lang)}”
                    </Button>
                  ),
                )}
                <span className="ml-auto text-[11px] text-slate-400">{fmtDateTime(l.createdAt, lang)}</span>
              </div>
            </Card>
          ))}
        </div>
      )}
      {approving && (
        <ApproveModal
          lead={approving}
          onClose={() => setApproving(null)}
          onApproved={() => {
            load();
          }}
        />
      )}
    </div>
  );
}

/** Approve = create the resort's login. Asks for the /r/<slug> link and (optionally) another phone. */
function ApproveModal({ lead, onClose, onApproved }: { lead: PartnerLead; onClose: () => void; onApproved: () => void }) {
  const { lang, t } = useT();
  const [slug, setSlug] = useState(() => suggestResortSlug(lead.resort));
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState<{ phone: string; slug: string } | null>(null);

  async function approve(e: React.FormEvent) {
    e.preventDefault();
    const resortSlug = slug.trim();
    const invalid = approveInputError({ resortSlug, phone }, lead.phone);
    if (invalid) return setError(invalid);
    setError(null);
    setSaving(true);
    const r = await callApi<{ lead: PartnerLead }>(`/api/v1/partner-leads/${encodeURIComponent(lead.id)}`, {
      method: "PATCH",
      body: { status: "approved", resortSlug, ...(phone.trim() ? { phone: normalizePhone(phone) } : {}) },
    });
    setSaving(false);
    if (!r.ok) return setError(r.error);
    setDone({ phone: normalizePhone(phone.trim() || lead.phone || ""), slug: r.data.lead.resortSlug ?? resortSlug });
    onApproved();
  }

  return (
    <Modal open onClose={onClose} title={t(`อนุมัติ ${lead.resort}`, `Approve ${lead.resort}`)}>
      {done ? (
        <div className="space-y-3 text-sm" data-testid="approved-login">
          <p className="flex items-center gap-2 font-semibold text-emerald-700">
            <CheckCircle2 className="h-5 w-5" />
            {t("สร้างบัญชีรีสอร์ตแล้ว", "Resort login created")}
          </p>
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 rounded-xl bg-slate-50 p-3">
            <dt className="text-slate-500">{t("เบอร์เข้าระบบ", "Login phone")}</dt>
            <dd className="font-mono">{done.phone}</dd>
            <dt className="text-slate-500">{t("บทบาท", "Role")}</dt>
            <dd>{label("role.resort", lang)}</dd>
            <dt className="text-slate-500">{t("ลิงก์รีสอร์ต", "Resort link")}</dt>
            <dd className="font-mono">/r/{done.slug}</dd>
          </dl>
          <p className="text-xs text-slate-500">
            {t(
              "แจ้งรีสอร์ตให้เข้าระบบที่ /login ด้วยเบอร์นี้ (OTP ทาง SMS) แล้วจะเห็นหน้ารีสอร์ตใน /dashboard",
              "Tell the resort to sign in at /login with this phone (SMS code); they will see their resort screen on /dashboard.",
            )}
          </p>
          <Button block onClick={onClose}>
            {label("action.close", lang)}
          </Button>
        </div>
      ) : (
        <form onSubmit={approve} className="space-y-4">
          <Field
            label={t("ลิงก์รีสอร์ต (slug)", "Resort link (slug)")}
            hint={t(
              "ตัวพิมพ์เล็ก a-z, 0-9 และ - เช่น sita-beach → seatoo.co/r/sita-beach",
              "Lowercase a-z, 0-9 and - e.g. sita-beach → seatoo.co/r/sita-beach",
            )}
            error={error === "invalid_resort_slug" ? apiErrorText(error, lang) : undefined}
          >
            <Input
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              name="resortSlug"
              autoCapitalize="none"
              autoCorrect="off"
              required
            />
          </Field>
          <Field
            label={
              lead.phone
                ? t("เบอร์โทรสำหรับเข้าระบบ (ถ้าไม่ใช้เบอร์ในใบสมัคร)", "Login phone (if not the one on the application)")
                : t("เบอร์โทรสำหรับเข้าระบบ (จำเป็น)", "Login phone (required)")
            }
            hint={lead.phone ? t(`เว้นว่าง = ใช้ ${lead.phone}`, `Leave empty to use ${lead.phone}`) : undefined}
            error={
              error === "phone_required"
                ? t("กรุณากรอกเบอร์โทรสำหรับเข้าระบบรีสอร์ต", "Enter a phone number for the resort login")
                : error === "invalid_phone"
                  ? apiErrorText(error, lang)
                  : undefined
            }
          >
            <Input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              name="phone"
              placeholder={lead.phone ?? "081-234-5678"}
              invalid={error === "phone_required" || error === "invalid_phone"}
            />
          </Field>
          {error && !["invalid_resort_slug", "phone_required", "invalid_phone"].includes(error) && (
            <p className="text-sm text-red-700">{apiErrorText(error, lang)}</p>
          )}
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>
              {label("action.back", lang)}
            </Button>
            <Button type="submit" loading={saving} className="flex-1">
              {t("อนุมัติและสร้างบัญชี", "Approve and create login")}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
