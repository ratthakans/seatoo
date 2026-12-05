"use client";

import { useCallback, useEffect, useState } from "react";
import { Activity, CarFront, CheckCircle2, Compass, Copy, Gauge, Plus, RefreshCw, Send, TrendingUp } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { thb } from "@seatoo/domain/format";
import { ROUTES } from "@seatoo/domain/routes";
import type { DriverProfile } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Card, Input, Select } from "@/components/shared/ui";
import { addDays, bangkokToday } from "@/components/backoffice/guarantee-cases";
import { callApi } from "./api";
import type { OpsRow } from "./ops-bookings";

/** Default HDY Gate 4 van pickup time = scheduled flight arrival + 45 min baggage/deplane buffer. */
function defaultVanTime(arrival: string): string {
  const m = /^(\d{1,2}):(\d{2})$/.exec(arrival.trim());
  if (!m) return arrival;
  const total = Number(m[1]) * 60 + Number(m[2]) + 45;
  const hh = String(Math.floor(total / 60) % 24).padStart(2, "0");
  const mm = String(total % 60).padStart(2, "0");
  return `${hh}:${mm}`;
}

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
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const [m, tel, wl] = await Promise.all([
      callApi<GateMetrics>("/api/v1/ops/metrics"),
      callApi<TelemetryData>("/api/v1/ops/telemetry"),
      callApi<WaitlistData>("/api/v1/ops/waitlist"),
    ]);
    if (m.ok) setMetrics(m.data);
    if (tel.ok) setTelemetry(tel.data);
    if (wl.ok) setWaitlist(wl.data);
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

          <Card className="grid gap-3 p-4 text-sm sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <p className="text-xs text-slate-500">{t("รายได้รวม (Gross)", "Gross Revenue")}</p>
              <p className="font-bold text-slate-900 tabular">{thb(metrics.grossRevenueThb)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">{t("ต้นทุนรถ–เรือ–หางยาว (COGS)", "Est. Van/Boat COGS")}</p>
              <p className="font-bold text-slate-900 tabular">
                -
                {thb(
                  Math.max(
                    0,
                    metrics.grossRevenueThb -
                      metrics.totalStripeFeesThb -
                      metrics.totalCommissionThb -
                      metrics.totalGuaranteeCostAbsorbedThb -
                      metrics.totalContributionThb,
                  ),
                )}
              </p>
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
 * Admin tab: Zero Staff at Airport → Gate 4 Auto-Dispatch manager + 1-Tap Driver Magic Link generator.
 */
export function AutoDispatchPanel({ rows, onReload }: { rows: OpsRow[] | null; onReload: () => void }) {
  const { t, lang } = useT();
  const toast = useToast();
  const [drivers, setDrivers] = useState<DriverProfile[]>([]);
  const [newName, setNewName] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newPlate, setNewPlate] = useState("");
  const [adding, setAdding] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState<Record<string, string>>({});
  const [vanTime, setVanTime] = useState<Record<string, string>>({});
  const [roomNumber, setRoomNumber] = useState<Record<string, string>>({});
  const today = bangkokToday();
  const tomorrow = addDays(today, 1);
  const [dateFilter, setDateFilter] = useState<"today" | "tomorrow" | "all">("all");
  const [magicLinks, setMagicLinks] = useState<Record<string, string>>({});
  const [busyCode, setBusyCode] = useState<string | null>(null);

  const loadDrivers = useCallback(async () => {
    const r = await callApi<{ drivers: DriverProfile[] }>("/api/v1/ops/drivers");
    if (r.ok) setDrivers(r.data.drivers);
  }, []);

  useEffect(() => {
    void loadDrivers();
  }, [loadDrivers]);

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
      toast("error", r.error);
    }
  }

  async function assign(b: OpsRow["booking"]) {
    const driverId = selectedDriver[b.code] || b.dispatch?.driverId || drivers[0]?.id;
    if (!driverId) {
      toast("error", t("กรุณาเลือกคนขับก่อน", "Select a driver first"));
      return;
    }
    setBusyCode(b.code);
    const r = await callApi<{ magicUrl: string; notified: boolean }>(`/api/v1/ops/bookings/${encodeURIComponent(b.code)}/dispatch`, {
      method: "PATCH",
      body: {
        driverId,
        vanTime: vanTime[b.code] || b.dispatch?.vanTime || defaultVanTime(b.flight.scheduledArrival),
        roomNumber: roomNumber[b.code] ?? b.roomNumber,
        notifyGuest: true,
      },
    });
    setBusyCode(null);
    if (r.ok) {
      setMagicLinks((m) => ({ ...m, [b.code]: r.data.magicUrl }));
      toast(
        "success",
        r.data.notified
          ? t("จัดคิวรถ + ส่ง WhatsApp Gate 4 ให้แขกแล้ว", "Dispatched + WhatsApp Gate 4 sent")
          : t("จัดคิวรถ + สร้างลิงก์คนขับแล้ว", "Dispatched + driver magic link ready"),
      );
      onReload();
    } else {
      toast("error", r.error);
    }
  }

  const activeBookings = (rows ?? [])
    .filter((r) => r.booking.status === "confirmed" || r.booking.status === "completed")
    .filter((r) => (dateFilter === "today" ? r.trip.date === today : dateFilter === "tomorrow" ? r.trip.date === tomorrow : true));

  return (
    <div className="space-y-6">
      <Card className="space-y-3 p-5">
        <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <CarFront className="h-4 w-4 text-brand-700" />
          {t("รายชื่อคนขับรถตู้ HDY Gate 4", "HDY Gate 4 Van Drivers")} ({drivers.length})
        </h3>
        <div className="flex flex-wrap gap-2">
          {drivers.map((d) => (
            <span key={d.id} className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-800">
              {d.name} · <span className="font-mono text-brand-800">{d.vanPlate}</span>
            </span>
          ))}
        </div>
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
          <h3 className="text-base font-bold text-slate-900">
            {t("จัดคิว Auto-Dispatch & สร้างลิงก์คนขับ (1-Tap LINE)", "Auto-Dispatch Queue & 1-Tap Driver Magic Links")}
          </h3>
          <div className="flex gap-1.5">
            {(
              [
                ["today", t("วันนี้", "Today")],
                ["tomorrow", t("พรุ่งนี้", "Tomorrow")],
                ["all", t("ทั้งหมด", "All")],
              ] as const
            ).map(([k, lbl]) => (
              <Button key={k} size="sm" variant={dateFilter === k ? "primary" : "outline"} onClick={() => setDateFilter(k)}>
                {lbl}
              </Button>
            ))}
          </div>
        </div>
        {activeBookings.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">{t("ยังไม่มีการจองที่ยืนยันแล้ว", "No confirmed bookings yet.")}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeBookings.map(({ booking: b, trip }) => (
              <div key={b.code} className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      <span className="font-mono">{b.code}</span> · {b.contact.name} ({b.quote.pax} {t("ท่าน", "pax")})
                    </p>
                    <p className="text-xs text-slate-500">
                      {trip.date} · {b.flight.code} ({b.flight.scheduledArrival}) → {t("เรือ", "Boat")} {trip.boat}
                    </p>
                  </div>
                  <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800">
                    {label(`dispatch.${b.dispatch?.status ?? "unassigned"}`, lang)}
                  </span>
                </div>

                <div className="grid gap-2 sm:grid-cols-4">
                  <Select
                    value={selectedDriver[b.code] ?? b.dispatch?.driverId ?? drivers[0]?.id ?? ""}
                    onChange={(e) => setSelectedDriver((s) => ({ ...s, [b.code]: e.target.value }))}
                    aria-label={t("เลือกคนขับ", "Select driver")}
                  >
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.vanPlate})
                      </option>
                    ))}
                  </Select>
                  <Input
                    placeholder={t("เวลารถตู้ (เช่น 08:50)", "Van time")}
                    value={vanTime[b.code] ?? b.dispatch?.vanTime ?? defaultVanTime(b.flight.scheduledArrival)}
                    onChange={(e) => setVanTime((s) => ({ ...s, [b.code]: e.target.value }))}
                  />
                  <Input
                    placeholder={t("ห้อง/วิลล่า (สำหรับ LINE Sync)", "Villa / Room")}
                    value={roomNumber[b.code] ?? b.roomNumber ?? ""}
                    onChange={(e) => setRoomNumber((s) => ({ ...s, [b.code]: e.target.value }))}
                  />
                  <Button loading={busyCode === b.code} onClick={() => void assign(b)}>
                    <Send className="h-4 w-4" />
                    {b.dispatch ? t("อัปเดตคิว & ส่ง", "Reassign & send") : t("จัดรถ & ส่ง Gate 4", "Dispatch Gate 4")}
                  </Button>
                </div>

                {magicLinks[b.code] && (
                  <div className="flex flex-wrap items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs">
                    <span className="font-semibold text-emerald-900">{t("ลิงก์คนขับ (ส่งใน LINE):", "Driver 1-tap link (LINE):")}</span>
                    <code className="min-w-0 flex-1 truncate font-mono text-emerald-800">{magicLinks[b.code]}</code>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard?.writeText(magicLinks[b.code]);
                        toast("success", t("คัดลอกลิงก์คนขับแล้ว", "Driver link copied"));
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      {t("คัดลอก", "Copy")}
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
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
