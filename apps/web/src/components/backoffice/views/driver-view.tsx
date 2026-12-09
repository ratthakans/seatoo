"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Link2, Plane, RefreshCw, ShieldAlert, Ship, Users, WifiOff } from "lucide-react";
import { errorText, label } from "@seatoo/design-tokens";
import { fmtDate } from "@seatoo/domain/format";
import type { User } from "@seatoo/domain/types";
import { useAuthModal, useT } from "@/components/shared/providers";
import { Button, Card, EmptyState, Input } from "@/components/shared/ui";
import { addDays, bangkokToday } from "@/components/backoffice/guarantee-cases";
import { apiErrorText } from "@/components/backoffice/status";
import { StatusBadge } from "@/components/backoffice/status-badge";
import { callApi } from "@/components/backoffice/views/api";
import { kpiText } from "@/components/backoffice/views/load-state";
import {
  driverRunsUrl,
  guaranteeStatusText,
  splitRuns,
  type DriverRun,
  type DriverRunsResponse,
} from "@/components/backoffice/views/driver-runs";

type T = (th: string, en: string) => string;

/**
 * X-2 / R-3 · Driver view. Owner decision 2026-12-09: a Gate 4 driver works ONLY from the magic link
 * `/driver/run/[token]` sent at dispatch (one trip per link). A signed-in driver here just sees a
 * short "you'll get a link for each trip" screen. Admin may open `?view=driver` read-only: the day's
 * runs from GET /api/v1/driver/runs (pier/admin) — first name, pax, flight and airport check-in, no buttons.
 */
export function DriverView({ user }: { user: User | null }) {
  const { lang, t } = useT();
  const { openAuth } = useAuthModal();
  const isDriver = user?.role === "driver";
  const allowed = Boolean(user && (user.role === "pier" || user.role === "admin"));

  const today = bangkokToday();
  const [date, setDate] = useState(today);
  const [data, setData] = useState<DriverRunsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (d: string) => {
    setLoading(true);
    const r = await callApi<DriverRunsResponse>(driverRunsUrl(d));
    setLoading(false);
    if (r.ok) {
      setData(r.data);
      setError(null);
    } else {
      setError(r.error);
    }
  }, []);

  useEffect(() => {
    if (!allowed) return;
    setData(null);
    void load(date);
  }, [allowed, date, load]);

  if (isDriver) return <DriverUseLink />;

  if (!allowed) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("งานรับส่งของคนขับ", "Driver runs")}
        body={t("หน้านี้สำหรับทีม SEATOO (ดูอย่างเดียว)", "This page is for the SEATOO team (read-only).")}
        action={<Button onClick={() => openAuth("/dashboard")}>{label("action.sign_in", lang)}</Button>}
      />
    );
  }

  const shown = data && data.date === date ? data : null;
  const { toPier, toAirport } = splitRuns(shown?.runs ?? []);

  return (
    <div className="space-y-5" data-testid="driver-view">
      <div className="rounded-2xl bg-brand-900 p-5 text-white">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">{label("role.driver", lang)}</p>
        <h1 className="mt-1 text-2xl font-bold">{fmtDate(date, lang, { weekday: true })}</h1>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Stat label={t("ผู้โดยสาร", "Travellers")} value={kpiText(shown, error, (d) => String(d.pax))} />
          <Stat label={t("ไปท่าเรือ", "To the pier")} value={kpiText(shown, error, () => String(toPier.length))} />
          <Stat label={t("ไปสนามบิน", "To the airport")} value={kpiText(shown, error, () => String(toAirport.length))} />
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
        <Button size="sm" variant="ghost" loading={loading} onClick={() => void load(date)} className="ml-auto min-h-11 sm:min-h-9">
          <RefreshCw className="h-4 w-4" />
          {t("รีเฟรช", "Refresh")}
        </Button>
      </div>

      {error && (
        <Card className="flex items-center gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <WifiOff className="h-5 w-5 shrink-0" />
          <span className="flex-1">
            {error === "offline" ? t("สัญญาณขาด — รายการอาจไม่อัปเดต", "No connection — the list may be stale") : apiErrorText(error, lang)}
          </span>
          <Button size="sm" variant="outline" onClick={() => void load(date)}>
            {label("action.retry", lang)}
          </Button>
        </Card>
      )}

      {!shown ? (
        !error && <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : shown.runs.length === 0 ? (
        <Card className="p-5 text-sm text-slate-600" data-testid="driver-no-runs">
          {date === today ? t("ไม่มีงานรับส่งในวันนี้", "No runs today.") : t("ไม่มีงานรับส่งในวันที่เลือก", "No runs on this date.")}
        </Card>
      ) : (
        <>
          {toPier.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                {t("สนามบินหาดใหญ่ → ท่าเรือปากบารา", "HDY airport → Pak Bara pier")}
              </h2>
              {toPier.map((run) => (
                <RunCard key={`p-${run.boat}`} run={run} t={t} lang={lang} />
              ))}
            </section>
          )}
          {toAirport.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
                {t("ท่าเรือปากบารา → สนามบินหาดใหญ่", "Pak Bara pier → HDY airport")}
              </h2>
              {toAirport.map((run) => (
                <RunCard key={`a-${run.boat ?? "none"}`} run={run} t={t} lang={lang} />
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function Stat({ label: text, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/10 px-2 py-2">
      <p className="text-xl font-bold tabular">{value}</p>
      <p className="text-[11px] leading-tight text-brand-100">{text}</p>
    </div>
  );
}

/** Read-only run card (R-3: steps are recorded only through the driver's magic link). */
function RunCard({ run, t, lang }: { run: DriverRun; t: T; lang: "th" | "en" }) {
  const toPier = run.direction === "to_pier";
  const title = toPier
    ? t(`เรือ ${run.boat ?? "—"}`, `Boat ${run.boat ?? "—"}`)
    : run.boat
      ? t(`เรือออกจากหลีเป๊ะ ${run.boat} (ถึงปากบารา +1.5 ชม.)`, `Boat leaves Lipe ${run.boat} (arr. Pak Bara +1.5h)`)
      : t("แขกยังไม่ได้เลือกเรือกลับ", "Return boat not chosen yet");

  return (
    <Card className="overflow-hidden" data-testid="driver-run" data-direction={run.direction}>
      <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3">
        <Ship className="h-5 w-5 shrink-0 text-brand-700" />
        <p className="flex-1 font-semibold text-slate-900">{title}</p>
        <span className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700">
          <Users className="h-4 w-4" />
          {t(`${run.pax} คน`, `${run.pax} pax`)}
        </span>
      </div>
      <ul className="divide-y divide-slate-100">
        {run.bookings.map((b) => {
          const gText = guaranteeStatusText(b.guaranteeStatus, lang);
          return (
            <li key={b.code} className="space-y-2 px-4 py-3" data-testid="driver-run-booking">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span className="text-base font-semibold text-slate-900">{b.leadName}</span>
                <span className="text-sm text-slate-600">{t(`${b.pax} คน`, `${b.pax} pax`)}</span>
                <span className="ml-auto font-mono text-xs text-slate-500">{b.code}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm text-slate-600">
                {b.flight && (
                  <span className="inline-flex items-center gap-1">
                    <Plane className="h-4 w-4" />
                    {b.flight.code} · {t("ถึง", "arr.")} {b.flight.scheduledArrival}
                  </span>
                )}
                {b.checkedIn && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {t("รับจากสนามบินแล้ว", "Picked up at HDY")}
                  </span>
                )}
                {b.guaranteeStatus && gText && (
                  <StatusBadge kind="guarantee" status={b.guaranteeStatus}>
                    {gText}
                  </StatusBadge>
                )}
              </div>
              {toPier && b.dispatch && (
                <p className="text-xs text-slate-600" data-testid="driver-run-step">
                  {label(`dispatch.${b.dispatch.status}`, lang)}
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

/** R-3 · What a signed-in driver sees: work comes by link, one per trip. */
function DriverUseLink() {
  const { lang, t } = useT();
  return (
    <div data-testid="driver-use-link">
      <EmptyState
        icon={<Link2 className="h-6 w-6" />}
        title={t("งานของคุณมาทางลิงก์", "Your trips come by link")}
        body={`${errorText("use_driver_link", lang)} ${t(
          "เปิดลิงก์จากข้อความเพื่อดูงานและกดแต่ละขั้น ไม่ต้องเข้าสู่ระบบที่นี่",
          "Open the link in the message to see the trip and tap each step — no need to sign in here.",
        )}`}
      />
    </div>
  );
}
