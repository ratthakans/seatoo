"use client";

import { useEffect, useMemo, useState } from "react";
import { ClipboardList, Plane, ShieldAlert, Ship, Users, WifiOff } from "lucide-react";
import { fmtDate } from "@seatoo/domain/format";
import type { User } from "@seatoo/domain/types";
import { useAuthModal, useT } from "@/components/shared/providers";
import { Badge, Button, Card, EmptyState, Segmented } from "@/components/shared/ui";
import {
  bangkokToday,
  CasesHeader,
  GuaranteeCaseList,
  statusLabel,
  statusTone,
  useGuaranteeCases,
  useSortedCases,
} from "@/components/dashboard/guarantee-cases";

/**
 * SEATOO Host portal (Hat Yai airport + Pak Bara pier), used on a phone.
 * Phase 1: built around Seamless Arrival Guarantee cases (GET/PATCH /api/v1/ops/guarantee-cases).
 * Today's full manifest + passenger check-in wait for v1 endpoints (see BACKLOG R-2 notes).
 */
export function PierPortal({ user }: { user: User | null }) {
  const { lang, t } = useT();
  const { openAuth } = useAuthModal();
  const allowed = Boolean(user && (user.role === "pier" || user.role === "admin"));

  const { cases, error, loading, reload } = useGuaranteeCases();
  const sorted = useSortedCases(allowed ? cases : null);
  const [scope, setScope] = useState<"today" | "all">("today");

  const today = bangkokToday();
  const todays = useMemo(
    () => sorted.filter((c) => c.booking?.date === today || c.newBoatDate === today || c.status === "at_risk"),
    [sorted, today]
  );
  // Nothing due today but open cases elsewhere → land on "All open" (until the Host picks a tab).
  const [touched, setTouched] = useState(false);
  useEffect(() => {
    if (!touched && cases && todays.length === 0 && sorted.length > 0) setScope("all");
  }, [touched, cases, todays.length, sorted.length]);
  const shown = scope === "today" ? todays : sorted;

  if (!allowed) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("SEATOO Host — สนามบิน & ท่าเรือ", "SEATOO Host — airport & pier")}
        body={t("เข้าสู่ระบบด้วยบัญชี Host เพื่อดูแขกวันนี้และจัดการเคสไฟลต์ดีเลย์", "Sign in with a Host account to see today's guests and handle delay cases.")}
        action={<Button onClick={() => openAuth("/partner/pier")}>{t("เข้าสู่ระบบ Host", "Host sign in")}</Button>}
      />
    );
  }

  const todayPax = todays.reduce((s, c) => s + (c.booking?.quote.pax ?? 0), 0);
  const atRisk = sorted.filter((c) => c.status === "at_risk").length;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-brand-900 p-5 text-white">
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">SEATOO Host</p>
        <h1 className="mt-1 text-2xl font-bold">{fmtDate(today, lang, { weekday: true })}</h1>
        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <Stat label={t("เคสเปิดอยู่", "Open cases")} value={cases ? String(sorted.length) : "…"} />
          <Stat label={t("เสี่ยงตกเรือ", "At risk")} value={cases ? String(atRisk) : "…"} danger={atRisk > 0} />
          <Stat label={t("แขกในเคสวันนี้", "Pax in today's cases")} value={cases ? String(todayPax) : "…"} />
        </div>
      </div>

      {error && (
        <Card className="flex items-center gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <WifiOff className="h-5 w-5 shrink-0" />
          <span className="flex-1">
            {error === "offline" ? t("สัญญาณขาด — ข้อมูลอาจไม่อัปเดต", "No connection — data may be stale") : t("โหลดเคสไม่สำเร็จ", "Could not load cases")} ({error})
          </span>
          <Button size="sm" variant="outline" onClick={reload}>
            {t("ลองใหม่", "Retry")}
          </Button>
        </Card>
      )}

      {/* Today's guests in a case — quick glance list */}
      {todays.length > 0 && (
        <Card className="overflow-hidden">
          <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3 text-sm font-semibold text-slate-900">
            <Users className="h-4 w-4 text-brand-700" />
            {t("แขกที่ต้องดูแลวันนี้", "Guests to look after today")}
          </div>
          <div className="divide-y divide-slate-100">
            {todays.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold text-slate-900">
                    {c.booking?.contact.name ?? c.bookingCode} <span className="text-sm font-normal text-slate-500">· {c.booking?.quote.pax ?? "?"} {t("ท่าน", "pax")}</span>
                  </p>
                  <p className="flex flex-wrap gap-x-3 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <Plane className="h-3.5 w-3.5" />
                      {c.flightCode} {c.revisedArrival ?? c.scheduledArrival}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Ship className="h-3.5 w-3.5" />
                      {c.newBoat ?? c.originalBoat}
                    </span>
                  </p>
                </div>
                <Badge tone={statusTone(c.status)} dot>
                  {statusLabel(c.status, t)}
                </Badge>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="space-y-3">
        <CasesHeader title={t("เคสการันตี", "Guarantee cases")} count={shown.length} loading={loading} onReload={reload} />
        <Segmented
          className="w-full"
          value={scope}
          onChange={(v) => {
            setTouched(true);
            setScope(v);
          }}
          options={[
            { value: "today", label: t(`วันนี้ (${todays.length})`, `Today (${todays.length})`) },
            { value: "all", label: t(`เปิดทั้งหมด (${sorted.length})`, `All open (${sorted.length})`) },
          ]}
        />
        {cases === null && !error ? (
          <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
        ) : (
          <GuaranteeCaseList
            cases={shown}
            onChanged={reload}
            emptyText={scope === "today" ? t("วันนี้ไม่มีเคส — ทุกคนทันเรือ", "No cases today — everyone is on track") : undefined}
          />
        )}
      </div>

      {/* Placeholder until the manifest / check-in endpoints exist */}
      <Card className="space-y-2 border-dashed p-4 text-sm text-slate-600">
        <p className="flex items-center gap-2 font-semibold text-slate-800">
          <ClipboardList className="h-4 w-4" />
          {t("รายชื่อผู้โดยสาร & เช็คอิน", "Passenger manifest & check-in")}
        </p>
        <p>
          {t(
            "รายชื่อแขกทั้งหมดของวันนี้ การเช็คอินที่สนามบิน/ท่าเรือ และ manifest กรมเจ้าท่า จะมาในเวอร์ชันถัดไป",
            "Today's full guest list, airport/pier check-in and the Marine Department manifest are coming in the next release."
          )}
        </p>
      </Card>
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
