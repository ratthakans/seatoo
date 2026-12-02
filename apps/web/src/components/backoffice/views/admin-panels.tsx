"use client";

import { useCallback, useEffect, useState } from "react";
import { Building2, Mail, Phone, RefreshCw, Undo2 } from "lucide-react";
import { fmtDate, fmtDateTime, thb } from "@seatoo/domain/format";
import type { PartnerLead } from "@seatoo/domain/types";
import { useT } from "@/components/shared/providers";
import { Badge, Button, Card } from "@/components/shared/ui";
import { apiErrorText } from "@/components/backoffice/guarantee-cases";
import type { OpsRow } from "@/components/backoffice/views/ops-bookings";

/**
 * D-3 (b): bookings paid after their hold expired on a full flight (`payment.lateRefundRequired`).
 * Ops refunds them in the Omise dashboard (no refund API yet).
 */
export function LateRefundsPanel({
  rows,
  error,
  loading,
  onReload,
}: {
  rows: OpsRow[] | null;
  error: string | null;
  loading: boolean;
  onReload: () => void;
}) {
  const { lang, t } = useT();
  const late = (rows ?? []).filter((r) => r.booking.payment?.lateRefundRequired);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Undo2 className="h-4 w-4 text-red-600" />
          {t("ต้องคืนเงิน (จ่ายหลังหมดเวลาจอง)", "Refunds due (paid after the hold expired)")}
          <Badge tone={late.length ? "danger" : "neutral"}>{late.length}</Badge>
        </h2>
        <Button size="sm" variant="ghost" loading={loading} onClick={onReload}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
      {error && (
        <p className="text-sm text-red-700">
          {apiErrorText(error, t)} ({error})
        </p>
      )}
      <p className="text-xs text-slate-500">
        {t(
          "ลูกค้าชำระเงินหลังที่นั่งถูกปล่อยและไฟลต์เต็มแล้ว — คืนเงินเต็มจำนวนใน Omise แล้วแจ้งลูกค้า",
          "The guest paid after their seats were released and the flight had filled up — refund in full in Omise, then contact the guest.",
        )}
      </p>
      {rows === null && !error ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : late.length === 0 ? (
        <Card className="p-5 text-sm text-slate-600">{t("ไม่มีรายการที่ต้องคืนเงิน", "Nothing to refund.")}</Card>
      ) : (
        <Card className="divide-y divide-slate-100">
          {late.map(({ booking: b }) => (
            <div key={b.code} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-semibold text-slate-900">
                  <a href={`/booking/${b.code}`} className="font-mono hover:underline">
                    {b.code}
                  </a>{" "}
                  · {b.contact.name} · {b.quote.pax} {t("ท่าน", "pax")}
                </p>
                <p className="text-xs text-slate-500">
                  {fmtDate(b.date, lang)} · {b.flight.code} · {b.payment?.method}
                  {b.payment?.paidAt ? ` · ${t("จ่ายเมื่อ", "paid")} ${fmtDateTime(b.payment.paidAt, lang)}` : ""}
                </p>
                <p className="text-xs text-slate-500">
                  <a href={`tel:${b.contact.phone}`} className="text-brand-700 underline">
                    {b.contact.phone}
                  </a>
                </p>
              </div>
              <div className="text-right">
                <p className="text-base font-bold text-red-700 tabular">{thb(b.quote.total)}</p>
                <Badge tone="danger">{t("ต้องคืนเงิน", "Refund")}</Badge>
              </div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

const INTENT_LABEL: Record<PartnerLead["intent"], [string, string]> = {
  info: ["ขอข้อมูล", "Info pack"],
  call: ["ขอนัดคุย", "Wants a call"],
  loi: ["พร้อมเซ็น LOI", "Ready for LOI"],
};

/** D-3 (a): resort leads from the /for-resorts form — GET /api/v1/partner-leads (admin). */
export function LeadsPanel() {
  const { lang, t } = useT();
  const [leads, setLeads] = useState<PartnerLead[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/partner-leads", { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "server_error");
        return;
      }
      setError(null);
      setLeads([...((d.leads ?? []) as PartnerLead[])].sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
    } catch {
      setError("offline");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Building2 className="h-4 w-4 text-brand-700" />
          {t("รีสอร์ตที่สนใจ", "Resort leads")}
          {leads && <Badge tone="brand">{leads.length}</Badge>}
        </h2>
        <Button size="sm" variant="ghost" loading={loading} onClick={load}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
      {error && (
        <p className="text-sm text-red-700">
          {apiErrorText(error, t)} ({error})
        </p>
      )}
      {leads === null && !error ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : leads && leads.length === 0 ? (
        <Card className="p-5 text-sm text-slate-600">{t("ยังไม่มีรีสอร์ตส่งฟอร์มเข้ามา", "No leads from /for-resorts yet.")}</Card>
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {leads?.map((l) => (
            <Card key={l.id} className="space-y-2 p-4 text-sm">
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
                  <Badge tone={l.intent === "loi" ? "success" : l.intent === "call" ? "brand" : "neutral"}>
                    {t(...INTENT_LABEL[l.intent])}
                  </Badge>
                  <Badge tone={l.status === "new" ? "coral" : "neutral"}>{l.status}</Badge>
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
              <p className="text-[11px] text-slate-400">{fmtDateTime(l.createdAt, lang)}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
