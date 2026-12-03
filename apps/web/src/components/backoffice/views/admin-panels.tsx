"use client";

import { RefreshCw, Undo2 } from "lucide-react";
import { fmtDate, fmtDateTime, thb } from "@seatoo/domain/format";
import { useT } from "@/components/shared/providers";
import { Badge, Button, Card } from "@/components/shared/ui";
import { apiErrorText } from "@/components/backoffice/status";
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
      {error && <p className="text-sm text-red-700">{apiErrorText(error, lang)}</p>}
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
