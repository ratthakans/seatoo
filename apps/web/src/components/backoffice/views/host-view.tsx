"use client";

import { useMemo, useState } from "react";
import {
  Anchor,
  BellRing,
  CarFront,
  CheckCircle2,
  Download,
  Plane,
  RefreshCw,
  Search,
  ShieldAlert,
  Ship,
  Umbrella,
  Users,
  WifiOff,
} from "lucide-react";
import type { CheckInPoint, ConciergeBooking } from "@seatoo/domain/concierge";
import { findResort } from "@seatoo/domain/resorts";
import { label } from "@seatoo/design-tokens";
import { fmtDate } from "@seatoo/domain/format";
import type { User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { Button, Card, EmptyState, Input, Skeleton, cn } from "@/components/shared/ui";
import {
  addDays,
  bangkokToday,
  CasesHeader,
  GuaranteeCaseList,
  useGuaranteeCases,
  useSortedCases,
} from "@/components/backoffice/guarantee-cases";
import { apiErrorText, checkInLabel, guaranteeLabel } from "@/components/backoffice/status";
import { StatusBadge } from "@/components/backoffice/status-badge";
import { HostReturns } from "@/components/backoffice/views/host-returns";
import { beachConfirmText, needsConfirm, visibleCheckInPoints } from "@/components/backoffice/views/host-checkin";
import { LoadErrorCard } from "@/components/backoffice/views/load-error";
import { kpiText } from "@/components/backoffice/views/load-state";
import { callApi } from "@/components/backoffice/views/api";
import { postCheckIn, useOpsBookings, type OpsRow } from "@/components/backoffice/views/ops-bookings";

type T = (th: string, en: string) => string;

const POINT_ICON: Record<CheckInPoint, typeof Plane> = { airport: Plane, pier: Anchor, beach: Umbrella };

/**
 * D-2 · SEATOO Host (role `pier`) — phone-first screen for HDY airport + Pak Bara pier.
 * Today's travellers by boat (after rebooking), check-in airport / pier / beach,
 * open guarantee cases and the Marine Department manifest (CSV) per boat.
 * Maps 1:1 to the Partner app "Host · Today" screen. P-18: "Going back" list to confirm return boats.
 */
export function HostView({ user }: { user: User | null }) {
  const { lang, t } = useT();
  const { openAuth } = useAuthModal();
  const allowed = Boolean(user && (user.role === "pier" || user.role === "admin"));
  // Airport check-in is for ops only: the airport has no SEATOO staff (Gate 4 drivers use their link).
  const points = visibleCheckInPoints(user?.role);

  const today = bangkokToday();
  const [date, setDate] = useState(today);
  const [query, setQuery] = useState("");
  // No status filter: a beach check-in marks the booking `completed`, and the Host still needs to see it today.
  const { rows, error, loading, reload, setRows } = useOpsBookings({ date }, allowed);

  const { cases, error: casesError, loading: casesLoading, reload: reloadCases } = useGuaranteeCases();
  const openCases = useSortedCases(allowed ? cases : null);

  const travelling = useMemo(
    () => (rows ?? []).filter((r) => (r.booking.status === "confirmed" || r.booking.status === "completed") && r.trip.date === date),
    [rows, date],
  );
  const filteredTravelling = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return travelling;
    return travelling.filter((r) => {
      const hay = [
        r.booking.code,
        r.booking.contact.name,
        r.booking.flight.code,
        r.booking.dispatch?.vanPlate ?? "",
        r.booking.dispatch?.driverName ?? "",
        ...r.booking.passengers.map((p) => p.fullName),
      ]
        .join(" ")
        .toLowerCase();
      return hay.includes(q);
    });
  }, [travelling, query]);
  /** Booked for this date but moved to another day by a guarantee case. */
  const movedAway = useMemo(
    () => (rows ?? []).filter((r) => r.booking.status === "confirmed" && r.booking.date === date && r.trip.date !== date),
    [rows, date],
  );
  const boats = useMemo(() => {
    const map = new Map<string, OpsRow[]>();
    for (const r of filteredTravelling) map.set(r.trip.boat, [...(map.get(r.trip.boat) ?? []), r]);
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [filteredTravelling]);

  function updateBooking(b: ConciergeBooking) {
    setRows((prev) => prev?.map((r) => (r.booking.code === b.code ? { ...r, booking: b } : r)) ?? prev);
  }

  if (!allowed) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("SEATOO Host — สนามบิน & ท่าเรือ", "SEATOO Host — airport & pier")}
        body={t("เข้าสู่ระบบด้วยบัญชี Host เพื่อดูแขกวันนี้และเช็กอิน", "Sign in with a Host account to see today's guests and check them in.")}
        action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบ Host", "Host sign in")}</Button>}
      />
    );
  }

  const pax = travelling.reduce((s, r) => s + r.booking.quote.pax, 0);
  const atPier = travelling.filter((r) => r.booking.checkIn?.pier).reduce((s, r) => s + r.booking.quote.pax, 0);
  const atRisk = openCases.filter((c) => c.status === "at_risk").length;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-brand-900 p-5 text-white">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">SEATOO Host</p>
          <a
            href="#host-returns"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white transition hover:bg-white/25"
          >
            <Ship className="h-3.5 w-3.5" />
            {t("ขากลับ (Going back)", "Going back")}
          </a>
        </div>
        <h1 className="mt-1 text-2xl font-bold">{fmtDate(date, lang, { weekday: true })}</h1>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Stat label={t("ผู้โดยสาร", "Travellers")} value={kpiText(rows, error, () => String(pax))} />
          <Stat label={t("เช็กอินท่าเรือ", "Checked in at pier")} value={kpiText(rows, error, () => `${atPier}/${pax}`)} />
          <Stat
            label={guaranteeLabel("at_risk", lang)}
            value={kpiText(cases, casesError, () => String(atRisk))}
            danger={!casesError && atRisk > 0}
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" className="min-h-11 sm:min-h-9" variant={date === today ? "primary" : "outline"} onClick={() => setDate(today)}>
          {t("วันนี้", "Today")}
        </Button>
        <Button
          size="sm"
          className="min-h-11 sm:min-h-9"
          variant={date === addDays(today, 1) ? "primary" : "outline"}
          onClick={() => setDate(addDays(today, 1))}
        >
          {t("พรุ่งนี้", "Tomorrow")}
        </Button>
        <div className="w-40">
          <Input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-11 sm:h-9"
            aria-label={t("วันที่", "Date")}
          />
        </div>
        <Button size="sm" variant="ghost" loading={loading} onClick={reload} className="ml-auto min-h-11 sm:min-h-9">
          <RefreshCw className="h-4 w-4" />
          {t("รีเฟรช", "Refresh")}
        </Button>
      </div>

      {/* Quick guest search for fast pier check-in */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("ค้นหาด่วน: ชื่อแขก, ST-, ไฟลท์, ทะเบียนรถ…", "Quick search: name, ST-, flight, plate…")}
          aria-label={t("ค้นหาแขกวันนี้", "Search today's guests")}
          className="pl-10"
        />
      </div>

      {error && (
        <Card className="flex items-center gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <WifiOff className="h-5 w-5 shrink-0" />
          <span className="flex-1">
            {error === "offline" ? t("สัญญาณขาด — รายชื่ออาจไม่อัปเดต", "No connection — the list may be stale") : apiErrorText(error, lang)}
          </span>
          <Button size="sm" variant="outline" onClick={reload}>
            {label("action.retry", lang)}
          </Button>
        </Card>
      )}

      {rows === null && error ? null : rows === null ? (
        <div className="space-y-3" aria-busy="true">
          <Card className="space-y-3 p-5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </Card>
        </div>
      ) : boats.length === 0 && rows ? (
        <Card className="p-5 text-sm text-slate-600">
          {query.trim() ? t("ไม่พบแขกที่ตรงกับคำค้นหา", "No matching guests found.") : t("ไม่มีผู้โดยสารในวันนี้", "No travellers on this date.")}
        </Card>
      ) : (
        boats.map(([boat, list]) => (
          <BoatCard key={boat} boat={boat} date={date} rows={list} points={points} t={t} onUpdated={updateBooking} />
        ))
      )}

      {movedAway.length > 0 && (
        <Card className="p-4 text-sm text-slate-600">
          <p className="font-semibold text-slate-800">{t("ย้ายไปวันอื่นแล้ว", "Moved to another day")}</p>
          <ul className="mt-1 space-y-0.5">
            {movedAway.map((r) => (
              <li key={r.booking.code}>
                <span className="font-mono">{r.booking.code}</span> · {r.booking.contact.name} → {fmtDate(r.trip.date, lang)} {r.trip.boat}
              </li>
            ))}
          </ul>
        </Card>
      )}

      <div id="host-returns" className="scroll-mt-20">
        <HostReturns />
      </div>

      <div className="space-y-3">
        <CasesHeader
          title={t("เคสการันตีที่เปิดอยู่", "Open guarantee cases")}
          count={casesError ? undefined : openCases.length}
          loading={casesLoading}
          onReload={reloadCases}
        />
        {casesError ? (
          <LoadErrorCard error={casesError} onRetry={reloadCases} what={t("โหลดเคสการันตีไม่สำเร็จ", "Could not load guarantee cases")} />
        ) : cases === null ? (
          <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
        ) : (
          <GuaranteeCaseList
            cases={openCases}
            onChanged={() => {
              reloadCases();
              reload();
            }}
            emptyText={t("ไม่มีเคสเปิดอยู่ — ทุกคนทันเรือ", "No open cases — everyone is on track")}
          />
        )}
      </div>
    </div>
  );
}

function BoatCard({
  boat,
  date,
  rows,
  points,
  t,
  onUpdated,
}: {
  boat: string;
  date: string;
  rows: OpsRow[];
  points: readonly CheckInPoint[];
  t: T;
  onUpdated: (b: ConciergeBooking) => void;
}) {
  const pax = rows.reduce((s, r) => s + r.booking.quote.pax, 0);
  const manifestHref = `/api/v1/ops/manifest?date=${encodeURIComponent(date)}&boat=${encodeURIComponent(boat)}&format=csv`;
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
        <p className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Ship className="h-5 w-5 text-brand-700" />
          {t("เรือ", "Boat")} {boat}
          <span className="inline-flex items-center gap-1 text-sm font-normal text-slate-500">
            <Users className="h-3.5 w-3.5" /> {pax}
          </span>
        </p>
        <a
          href={manifestHref}
          download
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50"
        >
          <Download className="h-4 w-4" />
          {t("ดาวน์โหลด manifest (CSV)", "Download manifest (CSV)")}
        </a>
      </div>
      <div className="divide-y divide-slate-100">
        {rows.map((r) => (
          <GuestRow key={r.booking.code} row={r} points={points} t={t} onUpdated={onUpdated} />
        ))}
      </div>
    </Card>
  );
}

function GuestRow({
  row,
  points,
  t,
  onUpdated,
}: {
  row: OpsRow;
  points: readonly CheckInPoint[];
  t: T;
  onUpdated: (b: ConciergeBooking) => void;
}) {
  const { lang } = useT();
  const toast = useToast();
  const b = row.booking;
  const [pending, setPending] = useState<CheckInPoint | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [failed, setFailed] = useState<Partial<Record<CheckInPoint, string>>>({});
  const resort = b.source.type === "resort" ? findResort(b.source.resortSlug) : undefined;

  async function sendArrivalSync() {
    setSyncing(true);
    const r = await callApi<{ sent: boolean; booking: ConciergeBooking }>(
      `/api/v1/ops/bookings/${encodeURIComponent(b.code)}/arrival-sync`,
      {
        method: "POST",
        body: {},
      },
    );
    setSyncing(false);
    if (r.ok) {
      onUpdated(r.data.booking);
      if (r.data.sent) {
        toast("success", t("ส่ง LINE Arrival Sync ถึงฟร้อนท์รีสอร์ตแล้ว", "LINE Arrival Sync sent to resort front desk"));
      } else {
        toast("info", t("บันทึกเวลา sync แล้ว (ยังไม่ได้ตั้งค่า LINE key)", "Arrival Sync logged (LINE key not configured yet)"));
      }
    } else {
      toast("error", apiErrorText(r.error, lang));
    }
  }

  async function checkIn(point: CheckInPoint) {
    // Beach check-in completes the booking — ask first (R-11 / owner 2026-12-09).
    if (needsConfirm(point) && !window.confirm(beachConfirmText(b, t))) return;
    setPending(point);
    const r = await postCheckIn(b.code, point);
    setPending(null);
    if (r.ok) {
      setFailed((f) => ({ ...f, [point]: undefined }));
      onUpdated(r.booking);
      toast("success", `${b.code} · ${checkInLabel(point, lang)} ✓`);
    } else {
      setFailed((f) => ({ ...f, [point]: r.error }));
    }
  }

  return (
    <div className="space-y-3 px-4 py-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-slate-900">
            {b.contact.name}{" "}
            <span className="text-sm font-normal text-slate-500">
              · {b.quote.pax} {t("ท่าน", "pax")}
            </span>
          </p>
          <p className="flex flex-wrap gap-x-3 text-sm text-slate-600">
            <span className="font-mono">{b.code}</span>
            <span className="inline-flex items-center gap-1">
              <Plane className="h-3.5 w-3.5" />
              {b.flight.code} {b.flight.scheduledArrival}
            </span>
            <a href={`tel:${b.contact.phone}`} className="text-brand-700 underline">
              {b.contact.phone}
            </a>
          </p>
          {/* Names only — skip if single traveller with identical contact name. */}
          {(b.passengers.length > 1 || b.passengers[0]?.fullName !== b.contact.name) && (
            <p className="mt-0.5 text-xs text-slate-500">{b.passengers.map((p) => p.fullName).join(", ")}</p>
          )}
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px]">
            {b.dispatch && (
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-800">
                <CarFront className="h-3 w-3" />
                {b.dispatch.driverName} ({b.dispatch.vanPlate}) · {label(`dispatch.${b.dispatch.status}`, lang)}
              </span>
            )}
            {resort?.pontoonProtocol && (
              <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                {resort.name} · {label(`pontoon.${resort.pontoonProtocol}`, lang)}
              </span>
            )}
            <button
              type="button"
              disabled={syncing}
              onClick={() => void sendArrivalSync()}
              className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50"
            >
              <BellRing className="h-3 w-3" />
              {b.automation?.arrivalSyncSentAt
                ? t("LINE Sync แล้ว · ส่งซ้ำ", "LINE Synced · resend")
                : t("ส่ง LINE Arrival Sync", "Send LINE Arrival Sync")}
            </button>
          </div>
        </div>
        {row.trip.guarantee && (
          <StatusBadge kind="guarantee" status={row.trip.guarantee.status}>
            {guaranteeLabel(row.trip.guarantee.status, lang)}
          </StatusBadge>
        )}
      </div>
      <div className={cn("grid gap-2", points.length === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {points.map((point) => {
          const done = b.checkIn?.[point];
          const err = failed[point];
          const Icon = POINT_ICON[point];
          return (
            <button
              key={point}
              type="button"
              data-testid={`checkin-${point}`}
              disabled={Boolean(done) || pending !== null}
              onClick={() => checkIn(point)}
              className={cn(
                "flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-2 text-sm font-semibold transition",
                done
                  ? "border-emerald-500 bg-emerald-50 text-emerald-800"
                  : err
                    ? "border-red-500 bg-red-50 text-red-800 hover:bg-red-100"
                    : "border-slate-300 bg-white text-slate-800 hover:border-brand-500 hover:bg-brand-50",
                pending === point && "animate-pulse",
                pending !== null && !done && pending !== point && "opacity-60",
              )}
            >
              {done ? <CheckCircle2 className="h-5 w-5" /> : err ? <RefreshCw className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
              <span>{checkInLabel(point, lang)}</span>
              <span className="text-[11px] font-normal">
                {done
                  ? new Date(done.at).toLocaleTimeString(lang === "en" ? "en-GB" : "th-TH", {
                      hour: "2-digit",
                      minute: "2-digit",
                      timeZone: "Asia/Bangkok",
                    })
                  : pending === point
                    ? t("กำลังส่ง…", "Sending…")
                    : err
                      ? err === "offline"
                        ? t("ไม่มีสัญญาณ · แตะลองใหม่", "No signal · tap to retry")
                        : t("ไม่สำเร็จ · แตะลองใหม่", "Failed · tap to retry")
                      : t("เช็กอิน", "Check in")}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Stat({ label, value, danger }: { label: string; value: string; danger?: boolean }) {
  return (
    <div className="rounded-xl bg-white/10 px-2 py-2">
      <p className={danger ? "text-2xl font-bold text-red-300 tabular" : "text-2xl font-bold tabular"}>{value}</p>
      <p className="text-[11px] text-brand-100">{label}</p>
    </div>
  );
}
