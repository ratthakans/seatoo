"use client";

import { useState } from "react";
import { RefreshCw, Undo2 } from "lucide-react";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { fmtDate, fmtDateTime, thb } from "@seatoo/domain/format";
import { useT } from "@/components/shared/providers";
import { Badge, Button, Card } from "@/components/shared/ui";

import { LoadErrorCard } from "@/components/backoffice/views/load-error";
import { canRefund } from "@/components/backoffice/refund";
import type { OpsRow } from "@/components/backoffice/views/ops-bookings";
import { RefundDialog } from "@/components/backoffice/views/refund-dialog";

/**
 * D-3 (b): bookings paid after their hold expired on a full flight (`payment.lateRefundRequired`).
 * P-20: admin refunds the full amount here (POST /api/v1/ops/bookings/{code}/refund, through Stripe)
 * after a confirm step; the server clears `lateRefundRequired`, so the row leaves the list on reload.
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
  const [refunding, setRefunding] = useState<ConciergeBooking | null>(null);
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Undo2 className="h-4 w-4 text-red-600" />
          {t("ต้องคืนเงิน (จ่ายหลังหมดเวลาจอง)", "Refunds due (paid after the hold expired)")}
          {!error && rows && <Badge tone={late.length ? "danger" : "neutral"}>{late.length}</Badge>}
        </h2>
        <Button size="sm" variant="ghost" loading={loading} onClick={onReload}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>
      {error && <LoadErrorCard error={error} onRetry={onReload} />}
      <p className="text-xs text-slate-500">
        {t(
          "ลูกค้าชำระเงินหลังที่นั่งถูกปล่อยและไฟลต์เต็มแล้ว — กดคืนเงินเต็มจำนวน (คืนผ่าน Stripe ทันที) แล้วแจ้งลูกค้า",
          "The guest paid after their seats were released and the flight had filled up — refund in full here (sent through Stripe right away), then contact the guest.",
        )}
      </p>
      {error ? null : rows === null ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : late.length === 0 ? (
        <Card className="p-5 text-sm text-slate-600">{t("ไม่มีรายการที่ต้องคืนเงิน", "Nothing to refund.")}</Card>
      ) : (
        <Card className="divide-y divide-slate-100">
          {late.map(({ booking: b }) => (
            <div key={b.code} data-testid="late-refund-row" className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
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
              <div className="flex flex-col items-end gap-1.5 text-right">
                <p className="text-base font-bold text-red-700 tabular">{thb(b.quote.total)}</p>
                {canRefund(b) ? (
                  <Button size="sm" variant="danger" onClick={() => setRefunding(b)}>
                    <Undo2 className="h-4 w-4" />
                    {t(`คืนเงินเต็มจำนวน ${thb(b.quote.total)}`, `Refund in full ${thb(b.quote.total)}`)}
                  </Button>
                ) : (
                  <Badge tone="danger">{t("ต้องคืนเงิน", "Refund")}</Badge>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}
      {refunding && (
        <RefundDialog
          booking={refunding}
          onClose={() => setRefunding(null)}
          onRefunded={() => {
            setRefunding(null);
            onReload();
          }}
        />
      )}
    </div>
  );
}
