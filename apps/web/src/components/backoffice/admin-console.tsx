"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, CarFront, Clock, ShieldAlert, Users } from "lucide-react";
import type { User } from "@seatoo/domain/types";
import { useAuthModal, useT } from "@/components/shared/providers";
import { Button, Card, EmptyState, Tabs } from "@/components/shared/ui";
import { DelayLogPanel, ForceMajeurePanel, OpsGuaranteeCases, type FmBookingRow } from "@/components/backoffice/ops-guarantee";
import { bangkokToday } from "@/components/backoffice/guarantee-cases";
import { LateRefundsPanel } from "@/components/backoffice/views/admin-panels";
import { SHOW_MARKETPLACE_TABS } from "@/components/backoffice/flags";
import { AutoDispatchPanel, AutoOpsOverviewPanel } from "@/components/backoffice/views/auto-ops-panels";
import { MarketplaceCatalogPanel, MarketplacePayoutsPanel } from "@/components/backoffice/views/marketplace-ops-panel";
import { OpsBookingsPanel } from "@/components/backoffice/views/ops-bookings-panel";
import { PartnerApplicationsPanel } from "@/components/backoffice/views/partner-applications";
import { StaffAccountsPanel } from "@/components/backoffice/views/staff-accounts";
import { useOpsBookings } from "@/components/backoffice/views/ops-bookings";
import { recentFrom } from "@/components/backoffice/views/bookings-filter";

type ConsoleTab =
  "guarantee" | "autoops" | "dispatch" | "marketplace" | "catalog" | "refunds" | "bookings" | "applications" | "accounts" | "delays";

/**
 * Ops console (PLAN v7.1 §2): guarantee cases, refunds, Concierge bookings, partner applications,
 * staff accounts and the delay log. Every tab reads /api/v1 — the old trip-model tabs (overview,
 * dispatch, sea advisory, payouts) were cut in X-1.
 */
export function AdminConsole({ user }: { user: User | null }) {
  const router = useRouter();
  const { t } = useT();
  const { openAuth } = useAuthModal();

  // Gate 4 Vans + Bookings are the daily work, so they come first (owner 2026-12-09).
  const [tab, setTab] = useState<ConsoleTab>("dispatch");

  // D-3 (c): concierge bookings come from GET /api/v1/ops/bookings (all statuses), loaded once for every tab.
  // P-22: only recent trips (not finished before today − 30 days); the Bookings tab searches older ones on the server.
  const isAdmin = user?.role === "admin";
  const [recentSince] = useState(() => recentFrom(bangkokToday()));
  const ops = useOpsBookings({ from: recentSince }, isAdmin);
  const lateRefunds = ops.summary?.lateRefunds ?? 0;
  const kpi = useMemo(() => {
    const today = bangkokToday();
    const list = ops.rows ?? [];
    const todayConfirmed = list.filter(
      (r) => (r.booking.status === "confirmed" || r.booking.status === "completed") && r.trip.date === today,
    );
    const todayPax = todayConfirmed.reduce((sum, r) => sum + r.booking.quote.pax, 0);
    const needVan = list.filter((r) => r.booking.status === "confirmed" && r.trip.date >= today && !r.booking.dispatch?.driverId).length;
    const pendingPay = list.filter((r) => r.booking.status === "pending_payment").length;
    return { todayPax, todayCount: todayConfirmed.length, needVan, pendingPay };
  }, [ops.rows]);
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

  if (!user || user.role !== "admin") {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title="Seatoo Operations Console"
        body={t(
          "เข้าสู่ระบบด้วยบัญชีผู้ดูแลเพื่อจัดการเคสการันตี การจอง และบัญชีพาร์ทเนอร์",
          "Sign in with an Operations account to manage guarantee cases, bookings and partner accounts.",
        )}
        action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบ Operations", "Operations sign in")}</Button>}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="min-w-0">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Seatoo Operations</p>
        <h1 className="text-2xl font-bold text-slate-900">Operations Console</h1>
      </div>

      {/* B-6: Never mask failed Ops Bookings fetch as "0 / All clear" */}
      {ops.error && (
        <Card role="alert" className="flex flex-wrap items-center justify-between gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <span className="flex items-center gap-2 font-medium">
            <AlertTriangle className="h-4 w-4 shrink-0 text-red-600" />
            {t("โหลดข้อมูลการจองไม่สำเร็จ — ตัวเลข KPI ด้านล่างยังไม่พร้อมใช้งาน", "Could not load bookings — KPI figures below are unavailable.")}
          </span>
          <Button size="sm" variant="outline" onClick={() => void ops.reload()}>
            {t("ลองใหม่", "Retry")}
          </Button>
        </Card>
      )}

      {/* Live Operations KPI Strip (cards double as B-7 quick-jumps on mobile 375px) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <button type="button" onClick={() => setTab("bookings")} className="text-left">
          <Card className="h-full p-4 transition hover:border-brand-300">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{t("ผู้โดยสารวันนี้", "Today's guests")}</span>
              <Users className="h-4 w-4 text-brand-700" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-brand-900 tabular">{ops.error ? "—" : ops.rows ? kpi.todayPax : "…"}</p>
            <p className="mt-0.5 text-[11px] text-slate-500 tabular">
              {ops.error ? t("ไม่ทราบ (โหลดไม่สำเร็จ)", "Unavailable") : ops.rows ? `${kpi.todayCount} ${t("บุ๊กกิ้งยืนยัน", "confirmed")}` : "—"}
            </p>
          </Card>
        </button>
        <button type="button" onClick={() => setTab("dispatch")} className="text-left">
          <Card className="h-full p-4 transition hover:border-brand-300">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{t("รอจัดรถ Gate 4", "Unassigned vans")}</span>
              <CarFront className={`h-4 w-4 ${ops.error ? "text-slate-400" : kpi.needVan > 0 ? "text-amber-600" : "text-emerald-600"}`} />
            </div>
            <p
              className={`mt-1.5 text-2xl font-bold tabular ${ops.error ? "text-slate-400" : kpi.needVan > 0 ? "text-amber-700" : "text-brand-900"}`}
            >
              {ops.error ? "—" : ops.rows ? kpi.needVan : "…"}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {ops.error
                ? t("ไม่ทราบ (โหลดไม่สำเร็จ)", "Unavailable")
                : !ops.rows
                  ? "—"
                  : kpi.needVan > 0
                    ? t("ไปที่แท็บรถตู้ Gate 4", "Assign in Gate 4 Vans")
                    : t("จัดรถครบแล้ว", "All vans assigned")}
            </p>
          </Card>
        </button>
        <button type="button" onClick={() => setTab("bookings")} className="text-left">
          <Card className="h-full p-4 transition hover:border-brand-300">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{t("รอชำระเงิน", "Pending payment")}</span>
              <Clock className="h-4 w-4 text-slate-400" />
            </div>
            <p className="mt-1.5 text-2xl font-bold text-brand-900 tabular">{ops.error ? "—" : ops.rows ? kpi.pendingPay : "…"}</p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {ops.error ? t("ไม่ทราบ (โหลดไม่สำเร็จ)", "Unavailable") : t("ล็อกที่นั่ง 30 นาที", "30-min seat hold")}
            </p>
          </Card>
        </button>
        <button type="button" onClick={() => setTab("refunds")} className="text-left">
          <Card
            className={`h-full p-4 transition hover:border-brand-300 ${!ops.error && lateRefunds > 0 ? "border-red-200 bg-red-50/60" : ""}`}
          >
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>{t("ต้องคืนเงินด่วน", "Refunds queue")}</span>
              <AlertTriangle
                className={`h-4 w-4 ${ops.error ? "text-slate-400" : lateRefunds > 0 ? "text-red-600" : "text-emerald-600"}`}
              />
            </div>
            <p
              className={`mt-1.5 text-2xl font-bold tabular ${ops.error ? "text-slate-400" : lateRefunds > 0 ? "text-red-700" : "text-brand-900"}`}
            >
              {ops.error ? "—" : ops.summary ? lateRefunds : "…"}
            </p>
            <p className="mt-0.5 text-[11px] text-slate-500">
              {ops.error
                ? t("ไม่ทราบ (โหลดไม่สำเร็จ)", "Unavailable")
                : !ops.summary
                  ? "—"
                  : lateRefunds > 0
                    ? t("จ่ายหลังหมดเวลาล็อก", "Paid after hold expired")
                    : t("ไม่มีรายการค้าง", "All clear")}
            </p>
          </Card>
        </button>
      </div>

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
            { value: "dispatch", label: t("รถตู้ Gate 4", "Gate 4 Vans") },
            { value: "bookings", label: t("การจองทั้งหมด", "Bookings"), count: ops.error ? undefined : ops.rows?.length },
            { value: "guarantee", label: t("เคสการันตี", "Guarantee cases") },
            { value: "refunds", label: t("ต้องคืนเงิน", "Refunds due"), count: ops.error ? undefined : lateRefunds },
            { value: "autoops", label: t("Auto-Ops & Gate 2", "Auto-Ops & Gate 2") },
            ...(SHOW_MARKETPLACE_TABS ? [{ value: "marketplace" as const, label: t("Marketplace & การเงิน", "Marketplace Ledger") }] : []),
            { value: "catalog", label: t("สินค้า & Margin", "Catalog & Quotas") },
            { value: "applications", label: t("ใบสมัครพาร์ทเนอร์", "Partner applications") },
            { value: "accounts", label: t("บัญชีทีมงาน", "Staff & partner accounts") },
            { value: "delays", label: t("บันทึกดีเลย์", "Delay log") },
          ]}
        />
      </div>

      {tab === "guarantee" && (
        // Force-majeure panel sits beside the cases only on wide screens (xl); below that it stacks underneath.
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          <div className="min-w-0">
            <OpsGuaranteeCases
              refreshKey={casesRefresh}
              onChanged={() => {
                ops.reload();
                router.refresh();
              }}
            />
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

      {tab === "autoops" && <AutoOpsOverviewPanel />}

      {SHOW_MARKETPLACE_TABS && tab === "marketplace" && <MarketplacePayoutsPanel />}

      {tab === "catalog" && <MarketplaceCatalogPanel />}

      {tab === "dispatch" && <AutoDispatchPanel rows={ops.rows} error={ops.error} onReload={ops.reload} />}

      {tab === "refunds" && <LateRefundsPanel rows={ops.rows} error={ops.error} loading={ops.loading} onReload={ops.reload} />}

      {tab === "bookings" && <OpsBookingsPanel rows={ops.rows} error={ops.error} loading={ops.loading} onReload={ops.reload} />}

      {tab === "applications" && <PartnerApplicationsPanel />}

      {tab === "accounts" && <StaffAccountsPanel />}

      {tab === "delays" && <DelayLogPanel />}
    </div>
  );
}
