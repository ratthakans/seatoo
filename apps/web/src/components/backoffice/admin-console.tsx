"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CheckCircle2, RefreshCw, Search, ShieldAlert, TrendingUp, Waves } from "lucide-react";
import { PARTNERS, findPartner } from "@seatoo/domain/catalog";
import { fmtDate, thb } from "@seatoo/domain/format";
import { Advisory, Payout, SeaLevel, Trip, User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, EmptyState, Input, Modal, Tabs } from "@/components/shared/ui";
import { DelayLogPanel, ForceMajeurePanel, OpsGuaranteeCases, type FmBookingRow } from "@/components/backoffice/ops-guarantee";
import { bangkokToday } from "@/components/backoffice/guarantee-cases";
import { LateRefundsPanel } from "@/components/backoffice/views/admin-panels";
import { PartnerApplicationsPanel } from "@/components/backoffice/views/partner-applications";
import { StaffAccountsPanel } from "@/components/backoffice/views/staff-accounts";
import { useOpsBookings } from "@/components/backoffice/views/ops-bookings";

export function AdminConsole({
  user,
  initialTrips,
  initialPayouts,
  initialAdvisory,
}: {
  user: User | null;
  initialTrips: Trip[];
  initialPayouts: Payout[];
  initialAdvisory?: Advisory;
}) {
  const router = useRouter();
  const { lang, t, l } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  const [tab, setTab] = useState<
    "guarantee" | "refunds" | "applications" | "accounts" | "delays" | "overview" | "bookings" | "dispatch" | "advisory" | "payouts"
  >("guarantee");

  // D-3 (c): concierge bookings come from GET /api/v1/ops/bookings (all statuses), not readDb().
  const isAdmin = user?.role === "admin";
  const ops = useOpsBookings({}, isAdmin);
  const lateRefunds = ops.summary?.lateRefunds ?? 0;
  /** Force-majeure picker: confirmed bookings travelling today or later (after any rebooking). */
  const conciergeBookings: FmBookingRow[] = useMemo(() => {
    const from = bangkokToday();
    return (ops.rows ?? [])
      .filter((r) => r.booking.status === "confirmed" && r.trip.date >= from)
      .map((r) => ({
        code: r.booking.code,
        guest: r.booking.contact.name,
        pax: r.booking.quote.pax,
        date: r.trip.date,
        flight: `${r.booking.flight.code} ${r.booking.flight.scheduledArrival}`,
        boat: r.trip.boat,
        guarantee: r.trip.guarantee?.status ?? null,
      }));
  }, [ops.rows]);
  const [casesRefresh, setCasesRefresh] = useState(0);
  const [trips, setTrips] = useState(initialTrips);
  const [payouts, setPayouts] = useState(initialPayouts);
  const [advisory, setAdvisory] = useState(initialAdvisory);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);
  const [hoveredDay, setHoveredDay] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const activeTrips = useMemo(() => trips.filter((x) => x.status !== "cancelled"), [trips]);
  const totalGmv = useMemo(() => activeTrips.reduce((s, x) => s + x.pricing.total, 0), [activeTrips]);
  const totalProfit = useMemo(() => activeTrips.reduce((s, x) => s + x.pricing.grossProfit, 0), [activeTrips]);
  const takeRate = totalGmv > 0 ? Math.round((totalProfit / totalGmv) * 100) : 0;

  // Daily GMV for bar chart (last 10 distinct trip dates)
  const dailySeries = useMemo(() => {
    const map = new Map<string, number>();
    activeTrips.forEach((tr) => map.set(tr.date, (map.get(tr.date) ?? 0) + tr.pricing.total));
    const entries = Array.from(map.entries())
      .sort((a, b) => (a[0] < b[0] ? -1 : 1))
      .slice(-10);
    const max = Math.max(1, ...entries.map((e) => e[1]));
    return entries.map(([date, value]) => ({ date, value, pct: Math.round((value / max) * 100) }));
  }, [activeTrips]);

  const filteredTrips = useMemo(() => {
    return trips.filter((tr) => {
      if (statusFilter !== "all" && tr.status !== statusFilter) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return tr.code.toLowerCase().includes(q) || tr.contact.name.toLowerCase().includes(q) || tr.contact.phone.includes(q);
    });
  }, [trips, statusFilter, query]);

  const dispatchLegs = useMemo(() => {
    return activeTrips
      .flatMap((trip) => trip.legs.map((leg) => ({ trip, leg })))
      .sort((a, b) => (a.leg.date + a.leg.time > b.leg.date + b.leg.time ? -1 : 1))
      .slice(0, 20);
  }, [activeTrips]);

  if (!user || user.role !== "admin") {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title="Seatoo Operations Console"
        body={t(
          "เข้าสู่ระบบด้วยบัญชีผู้ดูแลเพื่อจัดการการจอง การจ่ายงาน และรายได้",
          "Sign in with an Operations account to manage bookings, dispatch and payouts.",
        )}
        action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบ Operations", "Operations sign in")}</Button>}
      />
    );
  }

  async function adminAction(payload: Record<string, unknown>, successMsg: string) {
    setBusy(String(payload.action));
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        toast("error", t("ดำเนินการไม่สำเร็จ", "Action failed"));
        return;
      }
      const d = await res.json();
      if (d.trip) {
        setTrips((prev) => prev.map((x) => (x.code === d.trip.code ? d.trip : x)));
        setSelectedTrip((cur) => (cur?.code === d.trip.code ? d.trip : cur));
      }
      if (d.payouts) setPayouts(d.payouts);
      toast("success", successMsg);
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function publishSea(level: SeaLevel) {
    setBusy(`sea-${level}`);
    try {
      const res = await fetch("/api/advisory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level }),
      });
      if (res.ok) {
        const d = await res.json();
        setAdvisory(d.advisory);
        toast("success", t("อัปเดตประกาศสภาพทะเลเรียบร้อย", "Sea advisory updated"));
      }
    } finally {
      setBusy(null);
    }
  }

  async function syncLiveFlights() {
    setBusy("flight-sync");
    try {
      const res = await fetch("/api/cron/flight-watch");
      if (!res.ok) {
        toast("error", t("ไม่สามารถซิงค์ตารางบินได้", "Flight sync failed"));
        return;
      }
      const d = await res.json();
      // P-15: only live AeroDataBox data can say "on time". Anything else (simulated / error) = no verdict.
      if (d.source !== "aerodatabox-live") {
        toast(
          "error",
          t(
            "ไม่มีข้อมูลไฟลต์สด (AeroDataBox) ตอนนี้ — ยังยืนยันไม่ได้ว่าไฟลต์ตรงเวลา กรุณาเช็กกับสนามบินโดยตรง",
            "Live flight data (AeroDataBox) is unavailable right now — can't confirm flights are on time. Check with the airport directly.",
          ),
        );
        router.refresh();
        return;
      }
      if (d.guaranteeCasesOpened?.length > 0) {
        setCasesRefresh((n) => n + 1);
        toast(
          "info",
          t(`เปิดเคสการันตีใหม่ ${d.guaranteeCasesOpened.length} เคส`, `Opened ${d.guaranteeCasesOpened.length} new guarantee case(s)`),
        );
      }
      if (d.flagged?.length > 0) {
        toast(
          "info",
          t(
            `ตรวจพบไฟลต์ดีเลย์ ${d.flagged.length} บุ๊กกิ้ง — แจ้งเตือนพาร์ทเนอร์แล้ว`,
            `Detected ${d.flagged.length} delayed flight(s) — partners notified`,
          ),
        );
      } else {
        toast(
          "success",
          t(
            `ตรวจสอบ ${d.checkedTrips} ทริปกับตารางบินสด HDY แล้ว — ปกติทั้งหมด`,
            `Checked ${d.checkedTrips} trips against live HDY flights — all on time`,
          ),
        );
      }
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  const pendingPayouts = payouts.filter((p) => p.status === "pending");

  // Zero-Error Exception Alerts (delayed flights, declined legs, unassigned upcoming legs)
  const delayedTrips = activeTrips.filter((tr) => tr.delayReported && tr.status !== "completed");
  const declinedLegs = activeTrips.flatMap((tr) => tr.legs.filter((lg) => lg.status === "declined").map((lg) => ({ trip: tr, leg: lg })));
  const unacceptedLegs = activeTrips.flatMap((tr) => tr.legs.filter((lg) => lg.status === "assigned").map((lg) => ({ trip: tr, leg: lg })));
  const totalExceptions = delayedTrips.length + declinedLegs.length + unacceptedLegs.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Seatoo Operations</p>
          <h1 className="text-2xl font-bold text-slate-900">Operations Console</h1>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
          <Button size="sm" variant="outline" loading={busy === "flight-sync"} onClick={syncLiveFlights}>
            <RefreshCw className="h-3.5 w-3.5" />
            {t("ซิงค์ไฟลต์ดีเลย์สด (HDY)", "Sync live HDY flights")}
          </Button>
          {advisory && (
            <Badge
              tone={advisory.level === "calm" ? "success" : advisory.level === "moderate" ? "warning" : "danger"}
              dot
              className="max-w-full"
            >
              {/* A long sea note wraps inside the pill instead of pushing the page wider. */}
              <span className="min-w-0 whitespace-normal">
                {t("ทะเลหลีเป๊ะ", "Koh Lipe")}: {l(advisory.note)}
              </span>
            </Badge>
          )}
        </div>
      </div>

      {/* Zero-Error Exception Alert Panel */}
      {totalExceptions > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-bold text-amber-950">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              <span>{t(`แจ้งเตือนเฝ้าระวังกันตกเรือ (${totalExceptions} รายการ)`, `Operations Watchlist (${totalExceptions} items)`)}</span>
            </div>
            <Button size="sm" variant="outline" onClick={() => setTab("dispatch")}>
              {t("ไปหน้าจ่ายงาน", "Open Dispatch")}
            </Button>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {delayedTrips.map((tr) => (
              <button
                key={`delay-${tr.code}`}
                type="button"
                onClick={() => setSelectedTrip(tr)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 font-semibold text-red-800 hover:bg-red-100"
              >
                <span>
                  ✈ {t("ไฟล์ทดีเลย์", "Delayed")}: {tr.code} ({tr.contact.name})
                </span>
              </button>
            ))}
            {declinedLegs.map(({ trip, leg }) => (
              <button
                key={`dec-${trip.code}-${leg.id}`}
                type="button"
                onClick={() => setSelectedTrip(trip)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 font-semibold text-red-700 hover:bg-red-50"
              >
                <span>
                  ⚠ {t("ปฏิเสธงาน", "Declined")}: {trip.code} · {l(leg.title)}
                </span>
              </button>
            ))}
            {unacceptedLegs.slice(0, 4).map(({ trip, leg }) => (
              <button
                key={`un-${trip.code}-${leg.id}`}
                type="button"
                onClick={() => setSelectedTrip(trip)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-white px-2.5 py-1.5 font-medium text-amber-900 hover:bg-amber-100/50"
              >
                <span>
                  ⏳ {t("รอยืนยันรับงาน", "Awaiting accept")}: {trip.code} ({leg.time})
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {lateRefunds > 0 && (
        <button
          type="button"
          onClick={() => setTab("refunds")}
          className="flex w-full items-center gap-2 rounded-2xl border border-red-300 bg-red-50 p-4 text-left text-sm font-bold text-red-900 hover:bg-red-100"
        >
          <AlertTriangle className="h-4 w-4 text-red-600" />
          {t(
            `มี ${lateRefunds} การจองที่ต้องคืนเงิน (จ่ายหลังหมดเวลาจอง)`,
            `${lateRefunds} booking(s) need a refund (paid after the hold expired)`,
          )}
        </button>
      )}

      {/* The tab row scrolls sideways inside its own box; the page never gets wider. */}
      <div className="min-w-0">
        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "guarantee", label: t("เคสการันตี", "Guarantee cases") },
            { value: "refunds", label: t("ต้องคืนเงิน", "Refunds due"), count: lateRefunds },
            { value: "applications", label: t("ใบสมัครพาร์ทเนอร์", "Partner applications") },
            { value: "accounts", label: t("บัญชีทีมงาน", "Staff & partner accounts") },
            { value: "delays", label: t("บันทึกดีเลย์", "Delay log") },
            { value: "overview", label: t("ภาพรวม", "Overview") },
            { value: "bookings", label: t("การจองทั้งหมด", "Bookings"), count: trips.length },
            { value: "dispatch", label: t("ตารางจ่ายงาน", "Dispatch") },
            { value: "advisory", label: t("สภาพทะเล", "Sea Advisory") },
            { value: "payouts", label: t("โอนเงิน & กำไร", "Payouts & Unit Econ"), count: pendingPayouts.length },
          ]}
        />
      </div>

      {tab === "guarantee" && (
        // Force-majeure panel sits beside the cases only on wide screens (xl); below that it stacks underneath.
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            <OpsGuaranteeCases refreshKey={casesRefresh} />
          </div>
          <div className="min-w-0">
            <ForceMajeurePanel
              bookings={conciergeBookings}
              onOpened={() => {
                setCasesRefresh((n) => n + 1);
                ops.reload();
                router.refresh();
              }}
            />
          </div>
        </div>
      )}

      {tab === "refunds" && <LateRefundsPanel rows={ops.rows} error={ops.error} loading={ops.loading} onReload={ops.reload} />}

      {tab === "applications" && <PartnerApplicationsPanel />}

      {tab === "accounts" && <StaffAccountsPanel />}

      {tab === "delays" && <DelayLogPanel />}

      {/* OVERVIEW — Stripe / Linear Precision */}
      {tab === "overview" && (
        <div className="space-y-6">
          {/* Unified Hairline KPI Strip */}
          <div className="grid grid-cols-2 divide-y divide-neutral-200/80 overflow-hidden rounded-2xl border border-neutral-200/80 bg-white lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-neutral-500">{t("การจองทั้งหมด", "Active bookings")}</p>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 tabular">+14.2%</span>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-neutral-900 tabular">{activeTrips.length}</p>
              <p className="mt-1 text-[11px] text-neutral-400">{t("30 วันล่าสุด", "Last 30 days")}</p>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-neutral-500">{t("ยอดขายรวม (GMV)", "Gross volume")}</p>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 tabular">+18.6%</span>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-neutral-900 tabular">{thb(totalGmv)}</p>
              <p className="mt-1 text-[11px] text-neutral-400">{t("ชำระแล้วผ่าน PromptPay & บัตร", "Settled via PromptPay & Card")}</p>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <p className="flex items-center gap-1 text-xs font-medium text-neutral-500">
                  <TrendingUp className="h-3.5 w-3.5 text-emerald-600" /> {t("กำไรขั้นต้น", "Gross profit")}
                </p>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 tabular">
                  +{takeRate}%
                </span>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-emerald-700 tabular">{thb(totalProfit)}</p>
              <p className="mt-1 text-[11px] text-neutral-400">{t("Zero-stock net margin", "Zero-stock net margin")}</p>
            </div>
            <div className="p-5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-neutral-500">{t("รอโอนพาร์ทเนอร์", "Pending payouts")}</p>
                <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800 tabular">
                  {pendingPayouts.length}
                </span>
              </div>
              <p className="mt-2 text-3xl font-bold tracking-tight text-neutral-900 tabular">
                {thb(pendingPayouts.reduce((s, p) => s + p.amount, 0))}
              </p>
              <p className="mt-1 text-[11px] text-neutral-400">{t("รอบโอนรายวัน 19:00 น.", "Daily settlement 19:00")}</p>
            </div>
          </div>

          {/* Interactive Stripe-grade Daily Revenue Bar Chart */}
          <Card className="p-6">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-neutral-900">{t("ยอดขายรายวัน (10 วันล่าสุด)", "Daily gross volume")}</h2>
                <p className="text-xs text-neutral-500">{t("ชี้ที่แท่งกราฟเพื่อดูยอดขายแต่ละวัน", "Hover any bar to inspect daily settlement")}</p>
              </div>
              {hoveredDay && (
                <div className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white tabular">
                  {hoveredDay} · {thb(dailySeries.find((x) => x.date === hoveredDay)?.value ?? 0)}
                </div>
              )}
            </div>

            <div className="relative">
              {/* Subtle horizontal gridlines */}
              <div className="pointer-events-none absolute inset-x-0 top-0 flex h-40 flex-col justify-between">
                <div className="border-t border-dashed border-neutral-200/80" />
                <div className="border-t border-dashed border-neutral-200/80" />
                <div className="border-t border-dashed border-neutral-200/80" />
                <div className="border-t border-neutral-200" />
              </div>

              <div className="relative flex h-48 items-end gap-2 sm:gap-4">
                {dailySeries.map((d) => {
                  const active = hoveredDay === d.date;
                  return (
                    <div
                      key={d.date}
                      onMouseEnter={() => setHoveredDay(d.date)}
                      onMouseLeave={() => setHoveredDay(null)}
                      className="group flex h-full flex-1 cursor-pointer flex-col items-center justify-end gap-2"
                    >
                      <div className="flex h-40 w-full items-end justify-center">
                        <div
                          className={`w-full max-w-[44px] rounded-t-md transition-all duration-200 ${
                            active ? "bg-coral-500" : "bg-brand-800/85 group-hover:bg-brand-800"
                          }`}
                          style={{ height: `${Math.max(10, d.pct)}%` }}
                        />
                      </div>
                      <span className={`text-[11px] tabular ${active ? "font-bold text-neutral-900" : "text-neutral-400"}`}>
                        {d.date.slice(5)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* BOOKINGS */}
      {tab === "bookings" && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-slate-400" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("ค้นหารหัสการจอง ชื่อ หรือเบอร์โทร", "Search code, guest name or phone")}
                className="pl-9"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-11 rounded-xl border border-slate-300 bg-white px-3 text-sm font-medium"
            >
              <option value="all">{t("ทุกสถานะ", "All statuses")}</option>
              <option value="confirmed">{t("ยืนยันแล้ว", "Confirmed")}</option>
              <option value="in_progress">{t("กำลังเดินทาง", "In progress")}</option>
              <option value="completed">{t("เสร็จสิ้น", "Completed")}</option>
              <option value="cancelled">{t("ยกเลิก", "Cancelled")}</option>
            </select>
          </div>

          <Card className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">{t("รหัส", "Code")}</th>
                  <th className="px-4 py-3">{t("ผู้เดินทาง", "Traveler")}</th>
                  <th className="px-4 py-3">{t("วันเดินทาง", "Dates")}</th>
                  <th className="px-4 py-3 text-right">{t("ยอดรวม", "Total")}</th>
                  <th className="px-4 py-3 text-right">{t("กำไร", "Profit")}</th>
                  <th className="px-4 py-3">{t("สถานะ", "Status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTrips.map((tr) => (
                  <tr key={tr.code} onClick={() => setSelectedTrip(tr)} className="cursor-pointer transition hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono font-semibold text-brand-800">{tr.code}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{tr.contact.name}</p>
                      <p className="text-xs text-slate-500">
                        {tr.travelers} pax · {tr.contact.phone}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 tabular">{fmtDate(tr.date, lang)}</td>
                    <td className="px-4 py-3 text-right font-semibold tabular">{thb(tr.pricing.total)}</td>
                    <td className="px-4 py-3 text-right font-semibold text-emerald-700 tabular">{thb(tr.pricing.grossProfit)}</td>
                    <td className="px-4 py-3">
                      <Badge tone={tr.status === "cancelled" ? "danger" : tr.status === "completed" ? "neutral" : "brand"}>
                        {tr.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* DISPATCH */}
      {tab === "dispatch" && (
        <div className="space-y-3">
          {dispatchLegs.map(({ trip, leg }) => (
            <Card key={`${trip.code}-${leg.id}`} className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-brand-800">{trip.code}</span>
                  <span className="text-xs text-slate-500 tabular">
                    {fmtDate(leg.date, lang)} · {leg.time}
                  </span>
                  <Badge tone={leg.status === "completed" ? "success" : leg.status === "declined" ? "danger" : "brand"}>{leg.status}</Badge>
                </div>
                <p className="mt-0.5 text-sm font-semibold text-slate-900">{l(leg.title)}</p>
                <p className="text-xs text-slate-500">
                  {trip.contact.name} ({trip.travelers} pax)
                </p>
              </div>
              <div className="flex min-w-0 items-center gap-2">
                <select
                  value={leg.partnerId}
                  onChange={(e) =>
                    adminAction(
                      { action: "assign", tripCode: trip.code, legId: leg.id, partnerId: e.target.value },
                      t("มอบหมายผู้ให้บริการใหม่แล้ว", "Provider reassigned"),
                    )
                  }
                  className="h-9 w-full max-w-full rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-medium sm:w-auto"
                >
                  {PARTNERS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.role})
                    </option>
                  ))}
                </select>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* SEA ADVISORY */}
      {tab === "advisory" && (
        <div className="grid gap-4 md:grid-cols-3">
          {(["calm", "moderate", "suspended"] as const).map((level) => {
            const active = advisory?.level === level;
            return (
              <Card key={level} className={`p-5 space-y-3 ${active ? "border-brand-700 ring-1 ring-brand-700" : ""}`}>
                <Waves className="h-5 w-5 text-brand-700" />
                <h3 className="text-base font-semibold capitalize text-slate-900">{level}</h3>
                <Button
                  size="sm"
                  block
                  variant={active ? "secondary" : "primary"}
                  loading={busy === `sea-${level}`}
                  onClick={() => publishSea(level)}
                >
                  {active ? t("กำลังประกาศอยู่", "Currently active") : t("ประกาศสถานะนี้", "Publish")}
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {/* PAYOUTS & UNIT ECONOMICS */}
      {tab === "payouts" && (
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t("รายการโอนเงินพาร์ทเนอร์", "Partner payouts")}</h2>
                <p className="text-xs text-slate-500">
                  {t(`รอโอน ${pendingPayouts.length} รายการ`, `${pendingPayouts.length} pending`)} ·{" "}
                  {thb(pendingPayouts.reduce((s, p) => s + p.amount, 0))}
                </p>
              </div>
              {pendingPayouts.length > 0 && (
                <Button
                  size="sm"
                  variant="accent"
                  loading={busy === "payout"}
                  onClick={() =>
                    adminAction(
                      { action: "payout", ids: pendingPayouts.map((p) => p.id) },
                      t("อนุมัติการโอนเงินทั้งหมดแล้ว", "All pending payouts approved"),
                    )
                  }
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {t("อนุมัติโอนทั้งหมด", "Approve all pending")}
                </Button>
              )}
            </div>
            <div className="divide-y divide-slate-100">
              {payouts.slice(0, 15).map((p) => {
                const partner = findPartner(p.partnerId);
                return (
                  <div key={p.id} className="flex items-center justify-between gap-3 px-5 py-3.5 text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{partner?.name ?? p.partnerId}</p>
                      <p className="text-xs text-slate-500 font-mono">
                        {p.tripCode} · {partner?.bankAccount}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-3">
                      <span className="font-bold tabular">{thb(p.amount)}</span>
                      {p.status === "paid" ? (
                        <Badge tone="success">{t("โอนแล้ว", "Paid")}</Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => adminAction({ action: "payout", ids: [p.id] }, t("อนุมัติการโอนแล้ว", "Payout approved"))}
                        >
                          {t("โอนเงิน", "Pay")}
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="overflow-x-auto p-5">
            <h3 className="mb-3 text-base font-semibold text-slate-900">
              {t("Unit Economics มาตรฐาน (3 วัน 2 คืน / 2 ท่าน)", "Standard Unit Economics (3D2N · 2 travelers)")}
            </h3>
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-400">
                <tr>
                  <th className="py-2 pr-4">{t("รายการ", "Item")}</th>
                  <th className="py-2 px-3 text-right">{t("ราคาขาย", "Sell")}</th>
                  <th className="py-2 px-3 text-right">{t("ต้นทุน", "Cost")}</th>
                  <th className="py-2 pl-3 text-right">{t("กำไรขั้นต้น", "Gross Profit")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {[
                  ["HDY ↔ Pak Bara Van", 1400, 1100],
                  ["Speedboat + Beachfront Longtail", 2400, 1850],
                  ["Boutique Beachfront Stay (2 nights)", 9000, 7650],
                  ["Private Longtail Day Trip", 2200, 1700],
                  ["Sanitised Dive Gear + Action Cam", 900, 450],
                  ["Flight Delay Protection", 300, 50],
                ].map(([label, sell, cost]) => {
                  const profit = Number(sell) - Number(cost);
                  const pct = Math.round((profit / Number(sell)) * 100);
                  return (
                    <tr key={String(label)}>
                      <td className="py-2.5 pr-4 text-slate-700">{label}</td>
                      <td className="py-2.5 px-3 text-right tabular">{thb(Number(sell))}</td>
                      <td className="py-2.5 px-3 text-right text-slate-500 tabular">{thb(Number(cost))}</td>
                      <td className="py-2.5 pl-3 text-right font-semibold text-emerald-700 tabular">
                        {thb(profit)} ({pct}%)
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-slate-50 font-bold text-slate-900">
                  <td className="py-3 pr-4">Full Bundle Total</td>
                  <td className="py-3 px-3 text-right tabular">{thb(16200)}</td>
                  <td className="py-3 px-3 text-right tabular">{thb(12800)}</td>
                  <td className="py-3 pl-3 text-right text-emerald-700 tabular">{thb(3400)} (21%)</td>
                </tr>
              </tbody>
            </table>
          </Card>
        </div>
      )}

      {/* Booking Detail Modal */}
      <Modal
        open={Boolean(selectedTrip)}
        onClose={() => setSelectedTrip(null)}
        title={selectedTrip ? `${selectedTrip.code} · ${selectedTrip.contact.name}` : ""}
        size="lg"
      >
        {selectedTrip && (
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
              <span className="text-slate-600">
                {fmtDate(selectedTrip.date, lang)} – {fmtDate(selectedTrip.returnDate, lang)} · {selectedTrip.travelers} pax ·{" "}
                {selectedTrip.contact.phone}
              </span>
            </div>

            <div className="space-y-2">
              {selectedTrip.legs.map((leg) => (
                <div
                  key={leg.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 p-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">{l(leg.title)}</p>
                    <p className="text-slate-500">
                      {leg.date} {leg.time} · {findPartner(leg.partnerId)?.name}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={leg.status === "completed" ? "success" : "brand"}>{leg.status}</Badge>
                    {leg.status !== "completed" && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          adminAction(
                            { action: "leg_status", tripCode: selectedTrip.code, legId: leg.id, status: "completed" },
                            t("อัปเดตสถานะแล้ว", "Leg marked completed"),
                          )
                        }
                      >
                        {t("เสร็จสิ้น", "Complete")}
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {selectedTrip.status !== "cancelled" && (
              <div className="flex justify-end border-t border-slate-100 pt-3">
                <Button
                  size="sm"
                  variant="danger"
                  onClick={() => adminAction({ action: "cancel", tripCode: selectedTrip.code }, t("ยกเลิกการจองแล้ว", "Booking cancelled"))}
                >
                  {t("ยกเลิกการจอง", "Cancel booking")}
                </Button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
