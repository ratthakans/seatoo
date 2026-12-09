"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { CloudLightning, Plane, RefreshCw } from "lucide-react";
import { fmtDate } from "@seatoo/domain/format";
import type { GuaranteeStatus } from "@seatoo/domain/guarantee";
import type { FlightDelayRecord } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, Input, cn } from "@/components/shared/ui";
import {
  addDays,
  bangkokToday,
  CasesHeader,
  GuaranteeCaseList,
  useGuaranteeCases,
  useSortedCases,
} from "@/components/backoffice/guarantee-cases";
import { apiErrorText, guaranteeLabel } from "@/components/backoffice/status";
import { LoadErrorCard } from "@/components/backoffice/views/load-error";
import { kpiText } from "@/components/backoffice/views/load-state";

/** Minimal booking row the admin page passes in for the force-majeure picker. */
export interface FmBookingRow {
  code: string;
  guest: string;
  pax: number;
  date: string;
  flight: string;
  boat: string;
  guarantee: GuaranteeStatus | null;
}

/** R-3: open guarantee cases (same actions as the Host portal). */
export function OpsGuaranteeCases({ refreshKey, onChanged }: { refreshKey?: number; onChanged?: () => void }) {
  const { t } = useT();
  const { cases, error, loading, reload } = useGuaranteeCases();
  const sorted = useSortedCases(cases);

  useEffect(() => {
    if (refreshKey) reload();
  }, [refreshKey, reload]);

  return (
    <div className="space-y-3">
      <CasesHeader
        title={t("เคสการันตีที่เปิดอยู่", "Open guarantee cases")}
        count={error || !cases ? undefined : sorted.length}
        loading={loading}
        onReload={reload}
      />
      {error ? (
        <LoadErrorCard error={error} onRetry={reload} what={t("โหลดเคสการันตีไม่สำเร็จ", "Could not load guarantee cases")} />
      ) : cases === null ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : (
        <GuaranteeCaseList
          cases={sorted}
          onChanged={() => {
            reload();
            onChanged?.();
          }}
        />
      )}
    </div>
  );
}

/** R-3: force majeure — Marine Department suspends sailings → open cases for selected bookings. */
export function ForceMajeurePanel({ bookings, onOpened }: { bookings: FmBookingRow[]; onOpened: () => void }) {
  const { lang, t } = useT();
  const toast = useToast();
  const [date, setDate] = useState(bangkokToday());
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = useMemo(() => bookings.filter((b) => !date || b.date === date), [bookings, date]);

  function toggle(code: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(code)) n.delete(code);
      else n.add(code);
      return n;
    });
  }

  async function submit() {
    const codes = Array.from(selected);
    if (codes.length === 0) return;
    if (!window.confirm(t(`เปิดเคสเหตุสุดวิสัย ${codes.length} การจอง?`, `Open force-majeure cases for ${codes.length} booking(s)?`))) return;
    setBusy(true);
    try {
      const res = await fetch("/api/v1/ops/force-majeure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookingCodes: codes, note: note.trim() || undefined }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast("error", apiErrorText(d.error, lang));
        return;
      }
      toast("success", t(`เปิดเคสแล้ว ${d.cases?.length ?? 0} เคส`, `Opened ${d.cases?.length ?? 0} case(s)`));
      setSelected(new Set());
      setNote("");
      onOpened();
    } catch {
      toast("error", apiErrorText("offline", lang));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="space-y-4 p-4">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <CloudLightning className="h-4 w-4 text-amber-600" />
          {t("เหตุสุดวิสัย (งดเดินเรือ)", "Force majeure (sailings suspended)")}
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          {t(
            "เลือกการจองที่ได้รับผลกระทบ — SEATOO ย้ายเรือให้ฟรี แขกจ่ายค่าที่พักเอง",
            "Select affected bookings — free rebooking, guest pays accommodation.",
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
        <Button size="sm" variant="ghost" onClick={() => setDate(bangkokToday())}>
          {t("วันนี้", "Today")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setDate(addDays(bangkokToday(), 1))}>
          {t("พรุ่งนี้", "Tomorrow")}
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setDate("")}>
          {t("ทั้งหมด", "All")}
        </Button>
        {rows.length > 0 && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => setSelected(new Set(rows.filter((r) => r.guarantee !== "force_majeure").map((r) => r.code)))}
          >
            {t("เลือกทั้งหมด", "Select all")}
          </Button>
        )}
      </div>

      {rows.length === 0 ? (
        <p className="text-sm text-slate-500">{t("ไม่มีการจองที่ยืนยันแล้วในวันนี้", "No confirmed bookings for this date")}</p>
      ) : (
        <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
          {rows.map((b) => {
            const already = b.guarantee === "force_majeure";
            return (
              <label
                key={b.code}
                className={cn("flex cursor-pointer items-center gap-3 px-3 py-3", already && "cursor-default opacity-60")}
              >
                <input
                  type="checkbox"
                  className="h-5 w-5"
                  disabled={already}
                  checked={selected.has(b.code)}
                  onChange={() => toggle(b.code)}
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">
                    {b.guest} · {b.pax} {t("ท่าน", "pax")}
                  </p>
                  <p className="text-xs text-slate-500">
                    <span className="font-mono">{b.code}</span> · {fmtDate(b.date, lang)} · {b.flight} · {t("เรือ", "boat")} {b.boat}
                  </p>
                </div>
                {b.guarantee && <Badge tone="warning">{guaranteeLabel(b.guarantee, lang)}</Badge>}
              </label>
            );
          })}
        </div>
      )}

      <Input
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder={t("บันทึก เช่น ประกาศกรมเจ้าท่า เลขที่…", "Note, e.g. Marine Dept notice no.…")}
      />
      {/* Nothing selected → neutral grey; red only when the action can run. */}
      <Button
        variant={selected.size === 0 ? "outline" : "danger"}
        block
        loading={busy}
        disabled={selected.size === 0 || busy}
        onClick={submit}
      >
        <CloudLightning className="h-4 w-4" />
        {t(`เปิดเคสเหตุสุดวิสัย (${selected.size})`, `Open force-majeure cases (${selected.size})`)}
      </Button>
    </Card>
  );
}

/** R-3: flight delay log (live AeroDataBox data only) for cutoff calibration. */
export function DelayLogPanel() {
  const { lang, t } = useT();
  const [from, setFrom] = useState(addDays(bangkokToday(), -30));
  const [rows, setRows] = useState<FlightDelayRecord[] | null>(null);
  const [summary, setSummary] = useState<{ observed: number; delayed15: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/v1/ops/delay-log${from ? `?from=${from}` : ""}`, { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "server_error");
        return;
      }
      setError(null);
      setRows(d.rows ?? []);
      setSummary(d.summary ?? null);
    } catch {
      setError("offline");
    } finally {
      setLoading(false);
    }
  }, [from]);

  useEffect(() => {
    load();
  }, [load]);

  const pct = summary && summary.observed > 0 ? Math.round((summary.delayed15 / summary.observed) * 100) : 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <Plane className="h-4 w-4 text-brand-700" />
          {t("บันทึกไฟลต์ดีเลย์ HDY", "HDY flight delay log")}
        </h2>
        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-500">{t("ตั้งแต่", "From")}</span>
          <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="w-44" />
          <Button size="sm" variant="ghost" loading={loading} onClick={load}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Card className="p-4">
          <p className="text-xs text-slate-500">{t("ไฟลต์ที่บันทึก", "Observed")}</p>
          <p className="mt-1 text-2xl font-bold tabular">{kpiText(summary, error, (s) => String(s.observed))}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">{t("ดีเลย์ ≥15 นาที", "Delayed ≥15 min")}</p>
          <p className="mt-1 text-2xl font-bold text-amber-700 tabular">{kpiText(summary, error, (s) => String(s.delayed15))}</p>
        </Card>
        <Card className="p-4">
          <p className="text-xs text-slate-500">{t("อัตราดีเลย์", "Delay rate")}</p>
          <p className="mt-1 text-2xl font-bold tabular">{kpiText(summary, error, () => `${pct}%`)}</p>
        </Card>
      </div>

      {error && <LoadErrorCard error={error} onRetry={() => void load()} />}

      <Card className="overflow-x-auto">
        <table className="w-full min-w-[560px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-500">
            <tr>
              <th className="px-3 py-2">{t("วันที่", "Date")}</th>
              <th className="px-3 py-2">{t("ไฟลต์", "Flight")}</th>
              <th className="px-3 py-2">{t("ตามตาราง", "Scheduled")}</th>
              <th className="px-3 py-2">{t("ใหม่", "Revised")}</th>
              <th className="px-3 py-2 text-right">{t("ดีเลย์", "Delay")}</th>
              <th className="px-3 py-2">{t("สถานะ", "Status")}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows === null || error ? (
              <tr>
                <td colSpan={6} className="px-3 py-4 text-slate-500">
                  {error ? "—" : t("กำลังโหลด…", "Loading…")}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-4 text-slate-500">
                  {t("ยังไม่มีข้อมูล — บันทึกเฉพาะข้อมูลสดจาก AeroDataBox", "No rows yet — only live AeroDataBox data is recorded")}
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.key} className={r.delayMin >= 15 ? "bg-amber-50/60" : undefined}>
                  <td className="px-3 py-2 whitespace-nowrap">{fmtDate(r.date, lang)}</td>
                  <td className="px-3 py-2 font-mono font-semibold">{r.flightCode}</td>
                  <td className="px-3 py-2 tabular">{r.scheduledArrival}</td>
                  <td className="px-3 py-2 tabular">{r.revisedArrival ?? "—"}</td>
                  <td className={cn("px-3 py-2 text-right tabular", r.delayMin >= 15 && "font-bold text-amber-700")}>{r.delayMin} min</td>
                  <td className="px-3 py-2 text-xs text-slate-600">{r.status}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
