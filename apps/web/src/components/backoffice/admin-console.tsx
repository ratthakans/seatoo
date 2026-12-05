"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, ShieldAlert } from "lucide-react";
import type { User } from "@seatoo/domain/types";
import { useAuthModal, useT } from "@/components/shared/providers";
import { Button, EmptyState, Tabs } from "@/components/shared/ui";
import { DelayLogPanel, ForceMajeurePanel, OpsGuaranteeCases, type FmBookingRow } from "@/components/backoffice/ops-guarantee";
import { bangkokToday } from "@/components/backoffice/guarantee-cases";
import { LateRefundsPanel } from "@/components/backoffice/views/admin-panels";
import { AutoDispatchPanel, AutoOpsOverviewPanel } from "@/components/backoffice/views/auto-ops-panels";
import { OpsBookingsPanel } from "@/components/backoffice/views/ops-bookings-panel";
import { PartnerApplicationsPanel } from "@/components/backoffice/views/partner-applications";
import { StaffAccountsPanel } from "@/components/backoffice/views/staff-accounts";
import { useOpsBookings } from "@/components/backoffice/views/ops-bookings";
import { recentFrom } from "@/components/backoffice/views/bookings-filter";

type ConsoleTab = "guarantee" | "autoops" | "dispatch" | "refunds" | "bookings" | "applications" | "accounts" | "delays";

/**
 * Ops console (PLAN v7.1 §2): guarantee cases, refunds, Concierge bookings, partner applications,
 * staff accounts and the delay log. Every tab reads /api/v1 — the old trip-model tabs (overview,
 * dispatch, sea advisory, payouts) were cut in X-1.
 */
export function AdminConsole({ user }: { user: User | null }) {
  const router = useRouter();
  const { t } = useT();
  const { openAuth } = useAuthModal();

  const [tab, setTab] = useState<ConsoleTab>("guarantee");

  // D-3 (c): concierge bookings come from GET /api/v1/ops/bookings (all statuses), loaded once for every tab.
  // P-22: only recent trips (not finished before today − 30 days); the Bookings tab searches older ones on the server.
  const isAdmin = user?.role === "admin";
  const [recentSince] = useState(() => recentFrom(bangkokToday()));
  const ops = useOpsBookings({ from: recentSince }, isAdmin);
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
            { value: "autoops", label: t("Auto-Ops & Gate 2", "Auto-Ops & Gate 2") },
            { value: "dispatch", label: t("รถตู้ Gate 4", "Gate 4 Vans") },
            { value: "refunds", label: t("ต้องคืนเงิน", "Refunds due"), count: lateRefunds },
            { value: "bookings", label: t("การจองทั้งหมด", "Bookings"), count: ops.rows?.length },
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

      {tab === "autoops" && <AutoOpsOverviewPanel />}

      {tab === "dispatch" && <AutoDispatchPanel rows={ops.rows} onReload={ops.reload} />}

      {tab === "refunds" && <LateRefundsPanel rows={ops.rows} error={ops.error} loading={ops.loading} onReload={ops.reload} />}

      {tab === "bookings" && <OpsBookingsPanel rows={ops.rows} error={ops.error} loading={ops.loading} onReload={ops.reload} />}

      {tab === "applications" && <PartnerApplicationsPanel />}

      {tab === "accounts" && <StaffAccountsPanel />}

      {tab === "delays" && <DelayLogPanel />}
    </div>
  );
}
