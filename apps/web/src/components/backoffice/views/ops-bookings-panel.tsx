"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, Undo2 } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import type { ConciergeBooking, ConciergeStatus } from "@seatoo/domain/concierge";
import { fmtDate, thb } from "@seatoo/domain/format";
import { findResort } from "@seatoo/domain/resorts";
import { useT } from "@/components/shared/providers";
import { Badge, Button, Card, Input, Select } from "@/components/shared/ui";
import { StatusBadge } from "@/components/backoffice/status-badge";
import { bookingLabel, guaranteeLabel } from "@/components/backoffice/status";
import { LoadErrorCard } from "@/components/backoffice/views/load-error";
import {
  BOOKING_STATUSES,
  RECENT_DAYS,
  SERVER_SEARCH_CAP,
  SERVER_SEARCH_MIN,
  bookingsView,
  serverSearchQuery,
} from "@/components/backoffice/views/bookings-filter";
import { canRefund, refundState } from "@/components/backoffice/refund";
import { opsBookingsQs, useOpsBookings, type OpsRow } from "@/components/backoffice/views/ops-bookings";
import { RefundDialog } from "@/components/backoffice/views/refund-dialog";

/**
 * X-1b · Ops "Bookings" tab: every Concierge booking from GET /api/v1/ops/bookings (the parent
 * loads it once for all tabs). Search by code / guest name / phone, filter by status.
 * P-22: `rows` is the recent list (trips from the last 30 days). Typing 3+ characters searches
 * every booking on the server (`q`, debounced 300 ms, capped at 50 rows); shorter text filters
 * the recent list locally. Status words and colours come from design tokens; the date shown is where the guest actually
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
  const wanted = serverSearchQuery(query);
  const [debounced, setDebounced] = useState<string | null>(null);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(wanted), wanted === null ? 0 : 300);
    return () => clearTimeout(id);
  }, [wanted]);
  // The status goes to the server too, so the 50-row cap applies after it (not before a local filter).
  const searchStatus = status === "all" ? undefined : status;
  const search = useOpsBookings({ q: debounced ?? undefined, status: searchStatus }, debounced !== null);
  // Only use server rows that answer the text and status currently chosen.
  const searched =
    wanted !== null && debounced === wanted && search.loadedQs === opsBookingsQs({ q: wanted, status: searchStatus }) ? search.rows : null;
  const searching = wanted !== null && searched === null && !search.error;
  const view = useMemo(() => bookingsView(rows ?? [], searched, query, status), [rows, searched, query, status]);
  const shown = view.rows;
  const shownError = wanted !== null && search.error ? search.error : error;
  const reloadAll = () => {
    onReload();
    if (debounced !== null) search.reload();
  };
  const [refunding, setRefunding] = useState<ConciergeBooking | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative min-w-0 flex-1">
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
        <div className="flex items-center gap-2">
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as ConciergeStatus | "all")}
            aria-label={t("สถานะ", "Status")}
            className="w-full sm:w-44"
          >
            <option value="all">{t("ทุกสถานะ", "All statuses")}</option>
            {BOOKING_STATUSES.map((s) => (
              <option key={s} value={s}>
                {bookingLabel(s, lang)}
              </option>
            ))}
          </Select>
          <Button
            size="sm"
            variant="ghost"
            className="h-11 w-11 shrink-0 p-0"
            loading={loading || (wanted !== null && search.loading)}
            onClick={reloadAll}
            aria-label={t("รีเฟรช", "Refresh")}
          >
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {shownError && <LoadErrorCard error={shownError} onRetry={reloadAll} />}
      {searching && (
        <p className="text-xs text-slate-500" data-testid="ops-search-pending">
          {t("กำลังค้นหาการจองทั้งหมด…", "Searching all bookings…")}
        </p>
      )}

      {shownError ? null : rows === null ? (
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
      {view.source === "server" ? (
        <p className="text-xs text-slate-500" data-testid="ops-search-note">
          {t(`พบ ${shown.length} การจองจากทั้งหมด`, `${shown.length} booking(s) found across all dates`)}
          {view.capped && (
            <span className="font-medium text-amber-700">
              {" · "}
              {t(
                `แสดง ${SERVER_SEARCH_CAP} รายการล่าสุด — พิมพ์ให้เจาะจงขึ้น`,
                `Showing the latest ${SERVER_SEARCH_CAP} — type something more specific`,
              )}
            </span>
          )}
        </p>
      ) : (
        <p className="text-xs text-slate-500" data-testid="ops-search-note">
          {rows && rows.length > 0 && (
            <>
              {t(`แสดง ${shown.length} จาก ${rows.length} การจอง`, `Showing ${shown.length} of ${rows.length} bookings`)}
              {" · "}
            </>
          )}
          {t(
            `รายการนี้แสดงทริป ${RECENT_DAYS} วันล่าสุด — พิมพ์ ${SERVER_SEARCH_MIN} ตัวอักษรขึ้นไปเพื่อค้นหาการจองเก่า`,
            `This list shows trips from the last ${RECENT_DAYS} days — type ${SERVER_SEARCH_MIN}+ characters to search older bookings`,
          )}
        </p>
      )}
      {refunding && (
        <RefundDialog
          booking={refunding}
          editable
          onClose={() => setRefunding(null)}
          onRefunded={() => {
            setRefunding(null);
            reloadAll();
          }}
        />
      )}
    </div>
  );
}
