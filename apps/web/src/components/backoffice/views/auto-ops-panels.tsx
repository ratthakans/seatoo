"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, CarFront, CheckCircle2, Compass, Copy, Gauge, Link2, Plus, RefreshCw, Send, TrendingUp } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { thb } from "@seatoo/domain/format";
import { ROUTES } from "@seatoo/domain/routes";
import type { DriverProfile } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Card, Input, Modal, Select } from "@/components/shared/ui";
import { addDays, bangkokToday } from "@/components/backoffice/guarantee-cases";
import { apiErrorText } from "@/components/backoffice/status";
import { callApi } from "./api";
import {
  activeDrivers,
  chosenDriverId,
  defaultVanTime,
  dispatchPreview,
  dispatchQueue,
  isVanTime,
  type DispatchFilter,
  type DispatchPreview,
} from "./dispatch";
import { LoadErrorCard } from "./load-error";
import type { OpsRow } from "./ops-bookings";

interface GateMetrics {
  paymentProvider: string;
  leanOpexMonthlyThb: number;
  leanBreakEvenPax: number;
  paidBookings: number;
  paidPax: number;
  grossRevenueThb: number;
  totalStripeFeesThb: number;
  totalCommissionThb: number;
  totalGuaranteeCostAbsorbedThb: number;
  totalContributionThb: number;
  avgContributionPerPaxThb: number;
  zeroFeeRolloverCount: number;
  completionRatePct: number;
  pastTripsCount: number;
  completedTripsCount: number;
  gate2: {
    paxTargetMin: number;
    paxTargetMax: number;
    paxPassed: boolean;
    marginTargetThb: number;
    marginPassed: boolean;
    completionTargetPct: number;
    completionPassed: boolean;
  };
}

interface TelemetryData {
  configured: { baggageMin: number; vanMin: number; delayBufferMin: number; lastGuaranteedBoat: string; cutoff: string };
  observed: {
    baggageToGate4: { samples: number; avgMin: number | null; p90Min: number | null };
    gate4ToPierVan: { samples: number; avgMin: number | null; p90Min: number | null };
    pierToBeachBoat: { samples: number; avgMin: number | null; p90Min: number | null };
    flightDelay: { samples: number; avgMin: number | null; p90Min: number | null };
  };
  dynamicRecommendation: {
    baggageMin: number;
    vanMin: number;
    delayBufferMin: number;
    recommendedCutoff: string;
    confidence: "collecting" | "medium" | "high";
  };
  airlines: Array<{ airline: string; flights: number; delayed: number; avgDelayMin: number; maxDelayMin: number }>;
}

interface WaitlistData {
  entries: Array<{ id: string; route: string; createdAt: string }>;
  counts: Record<string, number>;
}

/**
 * Admin tab: Validation Gate 2 (Stripe Unit Economics) + Route Telemetry & Dynamic Cutoff Engine + Wave-2 Waitlist (v8.0).
 */
export function AutoOpsOverviewPanel() {
  const { t, lang } = useT();
  const [metrics, setMetrics] = useState<GateMetrics | null>(null);
  const [telemetry, setTelemetry] = useState<TelemetryData | null>(null);
  const [waitlist, setWaitlist] = useState<WaitlistData | null>(null);
  const [errors, setErrors] = useState<{ metrics: string | null; telemetry: string | null; waitlist: string | null }>({
    metrics: null,
    telemetry: null,
    waitlist: null,
  });
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [m, tel, wl] = await Promise.all([
      callApi<GateMetrics>("/api/v1/ops/metrics"),
      callApi<TelemetryData>("/api/v1/ops/telemetry"),
      callApi<WaitlistData>("/api/v1/ops/waitlist"),
    ]);
    // R-12: a failed load clears the old numbers and shows an error card — never stale or ฿0.
    setMetrics(m.ok ? m.data : null);
    setTelemetry(tel.ok ? tel.data : null);
    setWaitlist(wl.ok ? wl.data : null);
    setErrors({ metrics: m.ok ? null : m.error, telemetry: tel.ok ? null : tel.error, waitlist: wl.ok ? null : wl.error });
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Master Edition v8.0</p>
          <h2 className="text-lg font-bold text-slate-900">
            {t(
              "Validation Gate 2 · Stripe Unit Economics & Route Telemetry",
              "Validation Gate 2 · Stripe Unit Economics & Route Telemetry",
            )}
          </h2>
        </div>
        <Button size="sm" variant="outline" loading={loading} onClick={() => void load()}>
          <RefreshCw className="h-4 w-4" />
          {t("รีเฟรช", "Refresh")}
        </Button>
      </div>

      {errors.metrics && (
        <LoadErrorCard
          error={errors.metrics}
          onRetry={() => void load()}
          what={t("โหลดตัวเลข Gate 2 ไม่สำเร็จ", "Could not load Gate 2 numbers")}
        />
      )}
      {errors.telemetry && (
        <LoadErrorCard
          error={errors.telemetry}
          onRetry={() => void load()}
          what={t("โหลด Route Telemetry ไม่สำเร็จ", "Could not load route telemetry")}
        />
      )}
      {errors.waitlist && (
        <LoadErrorCard
          error={errors.waitlist}
          onRetry={() => void load()}
          what={t("โหลดยอดลงชื่อรอไม่สำเร็จ", "Could not load the waitlist")}
        />
      )}
      {!metrics && !telemetry && !waitlist && !errors.metrics && !errors.telemetry && !errors.waitlist && (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      )}

      {metrics && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <GateCard
              icon={<TrendingUp className="h-4 w-4 text-brand-700" />}
              title={t("ผู้โดยสารชำระเงิน (ด่าน 2)", "Paid Passengers (Gate 2)")}
              value={`${metrics.paidPax} / ${metrics.gate2.paxTargetMin}–${metrics.gate2.paxTargetMax}`}
              sub={t(`${metrics.paidBookings} การจอง · เป้า 60–100 คน`, `${metrics.paidBookings} bookings · target 60–100 pax`)}
              passed={metrics.gate2.paxPassed}
              progressPct={Math.min(100, Math.round((metrics.paidPax / metrics.gate2.paxTargetMax) * 100))}
            />
            <GateCard
              icon={<Activity className="h-4 w-4 text-brand-700" />}
              title={t("กำไรขั้นต้นเฉลี่ย / คน", "Avg Contribution / pax")}
              value={thb(metrics.avgContributionPerPaxThb)}
              sub={t(
                `เกณฑ์ ≥ ${thb(metrics.gate2.marginTargetThb)} · คุ้มทุน ${metrics.leanBreakEvenPax} คน/ด.`,
                `Target ≥ ${thb(metrics.gate2.marginTargetThb)} · Break-even ${metrics.leanBreakEvenPax}/mo`,
              )}
              passed={metrics.gate2.marginPassed}
            />
            <GateCard
              icon={<CheckCircle2 className="h-4 w-4 text-brand-700" />}
              title={t("อัตราถึงเกาะสำเร็จ", "Completion Rate")}
              value={metrics.pastTripsCount > 0 ? `${metrics.completionRatePct}%` : "—"}
              sub={
                metrics.pastTripsCount > 0
                  ? t(
                      `ถึงเกาะ ${metrics.completedTripsCount}/${metrics.pastTripsCount} ทริป · เกณฑ์ ≥ ${metrics.gate2.completionTargetPct}%`,
                      `Arrived ${metrics.completedTripsCount}/${metrics.pastTripsCount} · target ≥ ${metrics.gate2.completionTargetPct}%`,
                    )
                  : t("รอทริปแรกเดินทางเสร็จสิ้น", "Awaiting first completed trip")
              }
              passed={metrics.pastTripsCount > 0 && metrics.gate2.completionPassed}
            />
            <GateCard
              icon={<Gauge className="h-4 w-4 text-brand-700" />}
              title={t("เลื่อนเรือฟรี & ต้นทุนดีเลย์", "Zero-Fee Rollover & Delay Cost")}
              value={`${metrics.zeroFeeRolloverCount} ${t("เคสฟรี", "free")}`}
              sub={t(
                `ต้นทุนแก้เหตุสะสม ${thb(metrics.totalGuaranteeCostAbsorbedThb)} · Stripe fee ${thb(metrics.totalStripeFeesThb)}`,
                `Absorbed ${thb(metrics.totalGuaranteeCostAbsorbedThb)} · Stripe fee ${thb(metrics.totalStripeFeesThb)}`,
              )}
              passed={metrics.totalGuaranteeCostAbsorbedThb === 0 || metrics.avgContributionPerPaxThb >= metrics.gate2.marginTargetThb}
            />
          </div>

          <Card className="grid gap-3 p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-slate-500">{t("รายได้รวม (Gross)", "Gross Revenue")}</p>
              <p className="font-bold text-slate-900 tabular">{thb(metrics.grossRevenueThb)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t("ค่าธรรมเนียม Stripe", "Est. Stripe Fees")}</p>
              <p className="font-bold text-slate-900 tabular">-{thb(metrics.totalStripeFeesThb)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t("ค่าคอมรีสอร์ต 10%", "Resort Commission (10%)")}</p>
              <p className="font-bold text-slate-900 tabular">-{thb(metrics.totalCommissionThb)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t("Contribution สุทธิ (OpEx 35k/ด.)", "Net Contribution (35k OpEx/mo)")}</p>
              <p className="font-bold text-emerald-700 tabular">{thb(metrics.totalContributionThb)}</p>
            </div>
          </Card>
        </div>
      )}

      {telemetry && (
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {t("Route Telemetry & Dynamic Cutoff Engine", "Route Telemetry & Dynamic Cutoff Engine")}
              </h3>
              <p className="text-xs text-slate-500">
                {t(
                  `Cutoff ปัจจุบัน: ${telemetry.configured.cutoff} (เรือ ${telemetry.configured.lastGuaranteedBoat}) → แนะนำจากข้อมูลจริง: ${telemetry.dynamicRecommendation.recommendedCutoff} (${telemetry.dynamicRecommendation.confidence})`,
                  `Configured cutoff: ${telemetry.configured.cutoff} (${telemetry.configured.lastGuaranteedBoat} boat) → Data-driven recommendation: ${telemetry.dynamicRecommendation.recommendedCutoff} (${telemetry.dynamicRecommendation.confidence})`,
                )}
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 text-sm">
            <TelemetryBox
              title={t("รับกระเป๋า → Gate 4", "Landing → Gate 4 Pickup")}
              configured={`${telemetry.configured.baggageMin}m`}
              observed={telemetry.observed.baggageToGate4}
            />
            <TelemetryBox
              title={t("รถตู้ Gate 4 → ปากบารา", "Van Gate 4 → Pak Bara")}
              configured={`${telemetry.configured.vanMin}m`}
              observed={telemetry.observed.gate4ToPierVan}
            />
            <TelemetryBox
              title={t("สปีดโบ๊ท ปากบารา → หลีเป๊ะ", "Speedboat Pier → Beach")}
              configured="75m"
              observed={telemetry.observed.pierToBeachBoat}
            />
          </div>

          {telemetry.airlines.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="py-2 pr-3">{t("สายการบิน", "Airline")}</th>
                    <th className="py-2 pr-3">{t("เที่ยวบินที่เก็บได้", "Observed")}</th>
                    <th className="py-2 pr-3">{t("ดีเลย์ ≥15m", "Delayed ≥15m")}</th>
                    <th className="py-2 pr-3">{t("เฉลี่ย", "Avg delay")}</th>
                    <th className="py-2">{t("สูงสุด", "Max delay")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {telemetry.airlines.map((a) => (
                    <tr key={a.airline}>
                      <td className="py-2 pr-3 font-semibold text-slate-900">{a.airline}</td>
                      <td className="py-2 pr-3 tabular">{a.flights}</td>
                      <td className="py-2 pr-3 tabular">{a.delayed}</td>
                      <td className="py-2 pr-3 tabular">{a.avgDelayMin}m</td>
                      <td className="py-2 tabular">{a.maxDelayMin}m</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      )}

      {waitlist && (
        <Card className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Compass className="h-4 w-4 text-brand-700" />
              {t("ยอดลงชื่อรอคลื่น 2 (Phase 2 Demand)", "Wave-2 Island Waitlist (Phase 2 Demand)")}
            </h3>
            <span className="text-xs font-semibold text-slate-500">
              {t(`รวม ${waitlist.entries.length} รายชื่อ`, `${waitlist.entries.length} total sign-ups`)}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {ROUTES.filter((r) => r.status !== "live").map((r) => (
              <div key={r.id} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <p className="text-xs font-semibold text-slate-700">{r.island[lang]}</p>
                <p className="mt-1 text-xl font-bold text-brand-800 tabular">{waitlist.counts[r.id] ?? 0}</p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}

/**
 * Admin tab: HDY Gate 4 dispatch (R-3). Ops must choose an active driver, check exactly what the
 * guest will get (driver, plate, time, Gate 4) and then either send it to the guest or save without
 * messaging. The driver's magic link (`/driver/run/[token]`) comes from the dispatch response.
 */
export function AutoDispatchPanel({
  rows,
  error: rowsError,
  onReload,
}: {
  rows: OpsRow[] | null;
  error: string | null;
  onReload: () => void;
}) {
  const { t, lang } = useT();
  const toast = useToast();
  const [drivers, setDrivers] = useState<DriverProfile[] | null>(null);
  const [driversError, setDriversError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPlate, setNewPlate] = useState("");
  const [adding, setAdding] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Record<string, string>>({});
  const [vanTime, setVanTime] = useState<Record<string, string>>({});
  const [roomNumber, setRoomNumber] = useState<Record<string, string>>({});
  const today = bangkokToday();
  const tomorrow = addDays(today, 1);
  const [dateFilter, setDateFilter] = useState<DispatchFilter>("today");
  const [magicLinks, setMagicLinks] = useState<Record<string, string>>({});
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<{ row: OpsRow; driver: DriverProfile; vanTime: string; room: string | undefined } | null>(
    null,
  );

  const loadDrivers = useCallback(async () => {
    const r = await callApi<{ drivers: DriverProfile[] }>("/api/v1/ops/drivers");
    if (r.ok) {
      setDrivers(r.data.drivers);
      setDriversError(null);
    } else {
      setDriversError(r.error);
    }
  }, []);

  useEffect(() => {
    void loadDrivers();
  }, [loadDrivers]);

  const active = activeDrivers(drivers ?? []);
  const hiddenCount = (drivers?.length ?? 0) - active.length;

  async function addDriver(e: React.FormEvent) {
    e.preventDefault();
    setAdding(true);
    const r = await callApi<{ driver: DriverProfile }>("/api/v1/ops/drivers", {
      method: "POST",
      body: { name: newName, phone: newPhone, vanPlate: newPlate },
    });
    setAdding(false);
    if (r.ok) {
      setNewName("");
      setNewPhone("");
      setNewPlate("");
      toast("success", t("เพิ่มคนขับแล้ว", "Driver added"));
      void loadDrivers();
    } else {
      toast("error", apiErrorText(r.error, lang));
    }
  }

  /** Step 1: check the row, then open the confirm step. Nothing is sent yet. */
  function review(row: OpsRow) {
    const b = row.booking;
    const driverId = chosenDriverId(selectedDriver[b.code], b.dispatch?.driverId, drivers ?? []);
    const driver = active.find((d) => d.id === driverId);
    if (!driver) {
      toast("error", t("กรุณาเลือกคนขับก่อน", "Choose a driver first"));
      return;
    }
    const time = (vanTime[b.code] ?? b.dispatch?.vanTime ?? defaultVanTime(b.flight.scheduledArrival)).trim();
    if (!isVanTime(time)) {
      toast("error", t("ใส่เวลารถตู้แบบ 08:50", "Enter the van time like 08:50"));
      return;
    }
    setConfirming({ row, driver, vanTime: time, room: roomNumber[b.code] });
  }

  /** Step 2: PATCH dispatch. `notifyGuest: false` saves without messaging the guest. */
  async function send(notifyGuest: boolean) {
    if (!confirming) return;
    const { row, driver, vanTime: time, room } = confirming;
    const code = row.booking.code;
    setBusyCode(code);
    const r = await callApi<{ magicUrl: string; notified: boolean }>(`/api/v1/ops/bookings/${encodeURIComponent(code)}/dispatch`, {
      method: "PATCH",
      body: { driverId: driver.id, vanTime: time, ...(room !== undefined ? { roomNumber: room } : {}), notifyGuest },
    });
    setBusyCode(null);
    if (!r.ok) {
      toast("error", apiErrorText(r.error, lang));
      return;
    }
    setConfirming(null);
    setMagicLinks((m) => ({ ...m, [code]: r.data.magicUrl }));
    if (!notifyGuest) {
      toast("success", t("บันทึกคิวรถแล้ว (ยังไม่ได้ส่งข้อความหาแขก)", "Van saved (guest not messaged)"));
    } else if (r.data.notified) {
      toast("success", t("จัดรถแล้ว + ส่งข้อความ Gate 4 ให้แขกแล้ว", "Van assigned + Gate 4 message sent to the guest"));
    } else {
      toast(
        "error",
        t("บันทึกคิวรถแล้ว แต่ส่งข้อความหาแขกไม่สำเร็จ — โทรหรือส่งเอง", "Van saved, but the guest message did not go out — call or message them"),
      );
    }
    onReload();
  }

  /** Re-issue the driver link for an already-dispatched booking without messaging the guest. */
  async function getLink(code: string) {
    setBusyCode(code);
    const r = await callApi<{ magicUrl: string }>(`/api/v1/ops/bookings/${encodeURIComponent(code)}/dispatch`, {
      method: "PATCH",
      body: { notifyGuest: false },
    });
    setBusyCode(null);
    if (r.ok) setMagicLinks((m) => ({ ...m, [code]: r.data.magicUrl }));
    else toast("error", apiErrorText(r.error, lang));
  }

  function copyLink(url: string) {
    if (!navigator.clipboard) {
      toast("error", t("คัดลอกไม่สำเร็จ", "Copy failed"));
      return;
    }
    navigator.clipboard.writeText(url).then(
      () => toast("success", t("คัดลอกลิงก์คนขับแล้ว", "Driver link copied")),
      () => toast("error", t("คัดลอกไม่สำเร็จ", "Copy failed")),
    );
  }

  const queue = rows ? dispatchQueue(rows, dateFilter, today, tomorrow) : [];

  return (
    <div className="space-y-6" data-testid="dispatch-panel">
      <Card className="space-y-3 p-5">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <CarFront className="h-4 w-4 text-brand-700" />
          {t("คนขับรถตู้ HDY Gate 4", "HDY Gate 4 van drivers")}
          {drivers && !driversError && <span className="tabular">({active.length})</span>}
        </h3>
        {driversError ? (
          <LoadErrorCard
            error={driversError}
            onRetry={() => void loadDrivers()}
            what={t("โหลดรายชื่อคนขับไม่สำเร็จ", "Could not load drivers")}
          />
        ) : drivers === null ? (
          <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {active.map((d) => (
                <span key={d.id} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800">
                  {d.name} · <span className="font-mono text-brand-800">{d.vanPlate}</span>
                </span>
              ))}
              {active.length === 0 && <p className="text-sm text-slate-500">{t("ยังไม่มีคนขับที่ใช้งานอยู่", "No active drivers yet.")}</p>}
            </div>
            {hiddenCount > 0 && (
              <p className="text-xs text-slate-500">{t(`ซ่อนคนขับที่ปิดใช้งาน ${hiddenCount} คน`, `${hiddenCount} inactive driver(s) hidden`)}</p>
            )}
          </>
        )}
        <form onSubmit={addDriver} className="grid gap-2 pt-2 sm:grid-cols-4">
          <Input placeholder={t("ชื่อคนขับ", "Driver name")} value={newName} onChange={(e) => setNewName(e.target.value)} required />
          <Input placeholder={t("เบอร์โทร", "Phone")} value={newPhone} onChange={(e) => setNewPhone(e.target.value)} required />
          <Input
            placeholder={t("ทะเบียนรถ (เช่น กข 1234)", "Van plate")}
            value={newPlate}
            onChange={(e) => setNewPlate(e.target.value)}
            required
          />
          <Button type="submit" loading={adding}>
            <Plus className="h-4 w-4" />
            {t("เพิ่มคนขับ", "Add driver")}
          </Button>
        </form>
      </Card>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3">
          <h3 className="text-base font-bold text-slate-900">{t("จัดรถ Gate 4 (การจองที่ยืนยันแล้ว)", "Gate 4 vans (confirmed bookings)")}</h3>
          <div className="flex gap-1.5">
            {(
              [
                ["today", t("วันนี้", "Today")],
                ["tomorrow", t("พรุ่งนี้", "Tomorrow")],
                ["upcoming", t("ทุกวันถัดไป", "All upcoming")],
              ] as const
            ).map(([k, lbl]) => (
              <Button
                key={k}
                size="sm"
                variant={dateFilter === k ? "primary" : "outline"}
                aria-pressed={dateFilter === k}
                onClick={() => setDateFilter(k)}
              >
                {lbl}
              </Button>
            ))}
          </div>
        </div>
        {rowsError ? (
          <div className="p-4">
            <LoadErrorCard error={rowsError} onRetry={onReload} what={t("โหลดการจองไม่สำเร็จ", "Could not load bookings")} />
          </div>
        ) : rows === null ? (
          <p className="p-5 text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
        ) : queue.length === 0 ? (
          <p className="p-5 text-sm text-slate-500" data-testid="dispatch-empty">
            {dateFilter === "today"
              ? t("วันนี้ไม่มีการจองที่ยืนยันแล้ว", "No confirmed bookings today.")
              : dateFilter === "tomorrow"
                ? t("พรุ่งนี้ไม่มีการจองที่ยืนยันแล้ว", "No confirmed bookings tomorrow.")
                : t("ไม่มีการจองที่ยืนยันแล้วในวันถัดไป", "No upcoming confirmed bookings.")}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {queue.map((row) => {
              const { booking: b, trip } = row;
              const picked = chosenDriverId(selectedDriver[b.code], b.dispatch?.driverId, drivers ?? []);
              const link = magicLinks[b.code];
              return (
                <div key={b.code} className="space-y-3 p-4" data-testid="dispatch-row">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        <span className="font-mono">{b.code}</span> · {b.contact.name} ({b.quote.pax} {t("ท่าน", "pax")})
                      </p>
                      <p className="text-xs text-slate-500">
                        {trip.date} · {b.flight.code} ({b.flight.scheduledArrival}) → {t("เรือ", "Boat")} {trip.boat}
                        {b.dispatch && ` · ${b.dispatch.driverName} (${b.dispatch.vanPlate}) ${b.dispatch.vanTime}`}
                      </p>
                    </div>
                    <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
                      {label(`dispatch.${b.dispatch?.status ?? "unassigned"}`, lang)}
                    </span>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-4">
                    <Select
                      value={picked}
                      onChange={(e) => setSelectedDriver((s) => ({ ...s, [b.code]: e.target.value }))}
                      aria-label={t("เลือกคนขับ", "Choose driver")}
                      disabled={!drivers || Boolean(driversError)}
                    >
                      <option value="">{t("— เลือกคนขับ —", "— Choose driver —")}</option>
                      {active.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name} ({d.vanPlate})
                        </option>
                      ))}
                    </Select>
                    <Input
                      placeholder={t("เวลารถตู้ (เช่น 08:50)", "Van time (e.g. 08:50)")}
                      aria-label={t("เวลารถตู้", "Van time")}
                      value={vanTime[b.code] ?? b.dispatch?.vanTime ?? defaultVanTime(b.flight.scheduledArrival)}
                      onChange={(e) => setVanTime((s) => ({ ...s, [b.code]: e.target.value }))}
                    />
                    <Input
                      placeholder={t("ห้อง/วิลล่า (ไม่บังคับ)", "Villa / room (optional)")}
                      aria-label={t("ห้อง/วิลล่า", "Villa / room")}
                      value={roomNumber[b.code] ?? b.roomNumber ?? ""}
                      onChange={(e) => setRoomNumber((s) => ({ ...s, [b.code]: e.target.value }))}
                    />
                    <Button disabled={!picked || busyCode !== null} onClick={() => review(row)}>
                      <Send className="h-4 w-4" />
                      {b.dispatch ? t("เปลี่ยนคิวรถ…", "Change van…") : t("จัดรถ Gate 4…", "Assign Gate 4 van…")}
                    </Button>
                  </div>

                  {link ? (
                    <div
                      className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs"
                      data-testid="driver-link"
                    >
                      <span className="font-semibold text-emerald-900">
                        {t("ลิงก์คนขับ (ส่งให้คนขับ):", "Driver link (send to the driver):")}
                      </span>
                      <code className="min-w-0 flex-1 truncate font-mono text-emerald-800">{link}</code>
                      <Button size="sm" variant="outline" onClick={() => copyLink(link)}>
                        <Copy className="h-3.5 w-3.5" />
                        {t("คัดลอกลิงก์", "Copy link")}
                      </Button>
                    </div>
                  ) : (
                    b.dispatch && (
                      <Button size="sm" variant="ghost" loading={busyCode === b.code} onClick={() => void getLink(b.code)}>
                        <Link2 className="h-3.5 w-3.5" />
                        {t("ขอลิงก์คนขับ (ไม่ส่งข้อความหาแขก)", "Get driver link (guest not messaged)")}
                      </Button>
                    )
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {confirming && (
        <DispatchConfirmDialog
          preview={dispatchPreview(confirming.row, confirming.driver, confirming.vanTime)}
          code={confirming.row.booking.code}
          busy={busyCode === confirming.row.booking.code}
          onClose={() => setConfirming(null)}
          onSend={(notify) => void send(notify)}
        />
      )}
    </div>
  );
}

/** R-3 · Confirm step: exactly what the guest will get, before any message is sent. */
function DispatchConfirmDialog({
  preview: p,
  code,
  busy,
  onClose,
  onSend,
}: {
  preview: DispatchPreview;
  code: string;
  busy: boolean;
  onClose: () => void;
  onSend: (notifyGuest: boolean) => void;
}) {
  const { t, lang } = useT();
  return (
    <Modal open onClose={busy ? () => {} : onClose} title={t("ตรวจก่อนส่งให้แขก", "Check before sending to the guest")} size="sm">
      <div className="space-y-4 text-sm" data-testid="dispatch-confirm">
        <p className="text-slate-600">
          {t(`แขกจะได้รับข้อความนี้ทาง WhatsApp (${p.sendTo}):`, `The guest will get this on WhatsApp (${p.sendTo}):`)}
        </p>
        <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 rounded-xl bg-slate-50 p-3">
          <dt className="text-slate-500">{t("การจอง", "Booking")}</dt>
          <dd className="font-mono font-semibold text-slate-900">{code}</dd>
          <dt className="text-slate-500">{t("แขก", "Guest")}</dt>
          <dd className="font-medium text-slate-900">{p.guestName}</dd>
          <dt className="text-slate-500">{t("คนขับ", "Driver")}</dt>
          <dd className="font-semibold text-slate-900" data-testid="confirm-driver">
            {p.driverName}
          </dd>
          <dt className="text-slate-500">{t("ทะเบียนรถ", "Plate")}</dt>
          <dd className="font-mono font-semibold text-slate-900" data-testid="confirm-plate">
            {p.vanPlate}
          </dd>
          <dt className="text-slate-500">{t("เวลา", "Time")}</dt>
          <dd className="font-semibold text-slate-900 tabular" data-testid="confirm-time">
            {p.vanTime}
          </dd>
          <dt className="text-slate-500">{t("จุดรับ", "Pickup")}</dt>
          <dd className="font-semibold text-slate-900" data-testid="confirm-pickup">
            {p.pickupPoint}
          </dd>
        </dl>
        <div className="flex flex-col gap-2">
          <Button loading={busy} onClick={() => onSend(true)}>
            <Send className="h-4 w-4" />
            {t("ยืนยันและส่งให้แขก", "Confirm and send to the guest")}
          </Button>
          <Button variant="outline" disabled={busy} onClick={() => onSend(false)}>
            {t("บันทึกโดยไม่ส่งข้อความหาแขก", "Save without messaging the guest")}
          </Button>
          <Button variant="ghost" disabled={busy} onClick={onClose}>
            {label("action.back", lang)}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

function GateCard({
  icon,
  title,
  value,
  sub,
  passed,
  progressPct,
}: {
  icon: React.ReactNode;
  title: string;
  value: string;
  sub: string;
  passed: boolean;
  progressPct?: number;
}) {
  return (
    <Card className="space-y-1.5 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
          {icon}
          {title}
        </span>
        <span
          className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
            passed ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
          }`}
        >
          {passed ? "PASS" : "TRACKING"}
        </span>
      </div>
      <p className="text-2xl font-bold text-slate-900 tabular">{value}</p>
      {progressPct !== undefined && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-hairline">
          <div className="h-full rounded-full bg-brand-700 transition-all" style={{ width: `${progressPct}%` }} />
        </div>
      )}
      <p className="text-xs text-slate-500">{sub}</p>
    </Card>
  );
}

function TelemetryBox({
  title,
  configured,
  observed,
}: {
  title: string;
  configured: string;
  observed: { samples: number; avgMin: number | null; p90Min: number | null };
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-lg font-bold text-slate-900 tabular">
        {observed.avgMin !== null ? `${observed.avgMin}m` : "—"}
        <span className="ml-1.5 text-xs font-normal text-slate-500">
          (P90: {observed.p90Min !== null ? `${observed.p90Min}m` : "—"} · cfg {configured})
        </span>
      </p>
      <p className="text-[11px] text-slate-500">{observed.samples} samples</p>
    </div>
  );
}
