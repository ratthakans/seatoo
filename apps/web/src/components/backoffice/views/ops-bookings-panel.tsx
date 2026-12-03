"use client";

import { useMemo, useState } from "react";
import { RefreshCw, Search, Undo2 } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import type { ConciergeBooking, ConciergeStatus } from "@seatoo/domain/concierge";
import { fmtDate, thb } from "@seatoo/domain/format";
import { findResort } from "@seatoo/domain/resorts";
import { useT } from "@/components/shared/providers";
import { Badge, Button, Card, Input, Select } from "@/components/shared/ui";
import { StatusBadge } from "@/components/backoffice/status-badge";
import { apiErrorText, bookingLabel, guaranteeLabel } from "@/components/backoffice/status";
import { BOOKING_STATUSES, filterBookings } from "@/components/backoffice/views/bookings-filter";
import { canRefund, refundState } from "@/components/backoffice/refund";
import type { OpsRow } from "@/components/backoffice/views/ops-bookings";
import { RefundDialog } from "@/components/backoffice/views/refund-dialog";

/**
 * X-1b · Ops "Bookings" tab: every Concierge booking from GET /api/v1/ops/bookings (the parent
 * loads it once for all tabs). Search by code / guest name / phone, filter by status.
 * Status words and colours come from design tokens; the date shown is where the guest actually
 * travels after any rebooking (`trip.date`).
 * P-20: a paid booking with no completed refund has a "Refund" action (amount + reason, confirm
 * step); a refunded one shows "Refunded ฿X" instead.
 */
export function OpsBookingsPanel({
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
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<ConciergeStatus | "all">("all");
  const shown = useMemo(() => filterBookings(rows ?? [], query, status), [rows, query, status]);
  const [refunding, setRefunding] = useState<ConciergeBooking | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 basis-56">
          <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("ค้นหารหัสการจอง ชื่อ หรือเบอร์โทร", "Search code, guest name or phone")}
            aria-label={t("ค้นหาการจอง", "Search bookings")}
            className="pl-9"
          />
        </div>
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as ConciergeStatus | "all")}
          aria-label={t("สถานะ", "Status")}
          className="w-auto min-w-0 max-w-full"
        >
          <option value="all">{t("ทุกสถานะ", "All statuses")}</option>
          {BOOKING_STATUSES.map((s) => (
            <option key={s} value={s}>
              {bookingLabel(s, lang)}
            </option>
          ))}
        </Select>
        <Button size="sm" variant="ghost" loading={loading} onClick={onReload} aria-label={label("action.retry", lang)}>
          <RefreshCw className="h-4 w-4" />
        </Button>
      </div>

      {error && <p className="text-sm text-red-700">{apiErrorText(error, lang)}</p>}

      {rows === null && !error ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : shown.length === 0 ? (
        <Card className="p-5 text-sm text-slate-600">{t("ไม่พบการจอง", "No bookings found.")}</Card>
      ) : (
        <Card className="divide-y divide-slate-100">
          {shown.map(({ booking: b, trip }) => {
            const resortSlug = b.source.type === "resort" ? b.source.resortSlug : null;
            const resortName = resortSlug ? (findResort(resortSlug)?.name ?? resortSlug) : t("จองตรง", "Direct");
            return (
              <div
                key={b.code}
                data-testid="ops-booking-row"
                className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 text-sm"
              >
                <div className="min-w-0 flex-1 basis-60">
                  <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <a href={`/booking/${b.code}`} className="font-mono font-semibold text-brand-800 hover:underline">
                      {b.code}
                    </a>
                    <span className="font-medium text-slate-900">{b.contact.name}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 tabular">
                    {fmtDate(trip.date, lang)}
                    {trip.date !== b.date && (
                      <>
                        {" "}
                        ({t("เลื่อนจาก", "moved from")} {fmtDate(b.date, lang)})
                      </>
                    )}{" "}
                    · {trip.boat} · {t("ไฟลต์", "Flight")} {b.flight.code} {b.flight.scheduledArrival} · {b.quote.pax} {t("ท่าน", "pax")}
                  </p>
                  <p className="text-xs text-slate-500">
                    {resortName} ·{" "}
                    <a href={`tel:${b.contact.phone}`} className="text-brand-700 underline">
                      {b.contact.phone}
                    </a>
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                  {trip.guarantee && (
                    <StatusBadge kind="guarantee" status={trip.guarantee.status}>
                      {guaranteeLabel(trip.guarantee.status, lang)}
                    </StatusBadge>
                  )}
                  <StatusBadge kind="booking" status={b.status}>
                    {bookingLabel(b.status, lang)}
                  </StatusBadge>
                  {refundState(b) === "done" && (
                    <Badge tone="neutral" className="tabular">
                      <span data-testid="refunded-badge">
                        {label("booking.refunded", lang)} {thb(b.payment?.refund?.amountThb ?? 0)}
                      </span>
                    </Badge>
                  )}
                  {canRefund(b) && (
                    <Button size="sm" variant="outline" onClick={() => setRefunding(b)}>
                      <Undo2 className="h-4 w-4 text-red-600" />
                      {t("คืนเงิน", "Refund")}
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </Card>
      )}
      {rows && rows.length > 0 && (
        <p className="text-xs text-slate-500">
          {t(`แสดง ${shown.length} จาก ${rows.length} การจอง`, `Showing ${shown.length} of ${rows.length} bookings`)}
        </p>
      )}
      {refunding && (
        <RefundDialog
          booking={refunding}
          editable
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
