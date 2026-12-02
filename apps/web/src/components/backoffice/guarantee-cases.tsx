"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertTriangle, BedDouble, CheckCircle2, CloudLightning, Plane, RefreshCw, Ship, Users } from "lucide-react";
import { BOAT_SLOTS } from "@seatoo/domain/catalog";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { fmtDate, fmtDateTime, thb } from "@seatoo/domain/format";
import {
  allowedNextStatuses,
  OVERNIGHT_CAP_PER_ROOM,
  seatooPaysAccommodation,
  type GuaranteeCase,
  type GuaranteeStatus,
} from "@seatoo/domain/guarantee";
import { useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, Field, Input, Modal, Select } from "@/components/shared/ui";

export type CaseWithBooking = GuaranteeCase & { booking: ConciergeBooking | null };

type T = (th: string, en: string) => string;

/** Bangkok calendar date — the ops day for HDY / Pak Bara. */
export function bangkokToday() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
}

export function addDays(date: string, n: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const BOAT_TIMES = Array.from(new Set(BOAT_SLOTS.map((s) => s.time))).sort();

export function statusLabel(s: GuaranteeStatus, t: T) {
  switch (s) {
    case "on_track":
      return t("ทันเรือ", "On track");
    case "at_risk":
      return t("เสี่ยงตกเรือ", "At risk");
    case "rebooked":
      return t("ย้ายเรือแล้ว", "Rebooked");
    case "overnight_provided":
      return t("จัดที่พักค้างคืน", "Overnight provided");
    case "force_majeure":
      return t("เหตุสุดวิสัย", "Force majeure");
    case "resolved":
      return t("ปิดเคส", "Resolved");
  }
}

export function statusTone(s: GuaranteeStatus): "neutral" | "brand" | "success" | "warning" | "danger" | "coral" {
  switch (s) {
    case "at_risk":
      return "danger";
    case "force_majeure":
      return "warning";
    case "rebooked":
    case "overnight_provided":
      return "brand";
    case "on_track":
    case "resolved":
      return "success";
  }
}

const ERRORS: Record<string, [string, string]> = {
  invalid_transition: ["สถานะเคสเปลี่ยนไปแล้ว — รีเฟรชแล้วลองใหม่", "Case status changed — refresh and try again"],
  new_boat_required: ["ต้องระบุรอบเรือใหม่และวันที่", "New boat and date are required"],
  overnight_details_required: ["ต้องระบุชื่อที่พัก จำนวนห้อง และราคา", "Partner name, rooms and cost are required"],
  overnight_over_cap: [
    `ค่าห้องเกิน ${OVERNIGHT_CAP_PER_ROOM.toLocaleString()}฿/ห้อง`,
    `Room cost is over the ${OVERNIGHT_CAP_PER_ROOM.toLocaleString()} THB/room cap`,
  ],
  case_not_found: ["ไม่พบเคสนี้", "Case not found"],
  unauthorized: ["กรุณาเข้าสู่ระบบใหม่", "Please sign in again"],
  forbidden: ["บัญชีนี้ไม่มีสิทธิ์", "This account is not allowed"],
};

export function apiErrorText(code: string | undefined, t: T) {
  const e = code ? ERRORS[code] : undefined;
  return e ? t(e[0], e[1]) : t("ดำเนินการไม่สำเร็จ ลองใหม่อีกครั้ง", "Action failed — please retry");
}

/** Loads open guarantee cases from GET /api/v1/ops/guarantee-cases (admin / pier). */
export function useGuaranteeCases() {
  const [cases, setCases] = useState<CaseWithBooking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/ops/guarantee-cases", { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "server_error");
        return;
      }
      setError(null);
      setCases(d.cases ?? []);
    } catch {
      setError("offline");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { cases, error, loading, reload, setCases };
}

/** List of guarantee case cards with transition actions. Server enforces the same rules. */
export function GuaranteeCaseList({
  cases,
  onChanged,
  emptyText,
}: {
  cases: CaseWithBooking[];
  onChanged: () => void;
  emptyText?: string;
}) {
  const { t } = useT();
  const [action, setAction] = useState<{ c: CaseWithBooking; to: GuaranteeStatus } | null>(null);

  if (cases.length === 0) {
    return (
      <Card className="flex items-center gap-3 p-5 text-sm text-slate-600">
        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
        {emptyText ?? t("ไม่มีเคสที่เปิดอยู่", "No open cases")}
      </Card>
    );
  }

  return (
    <>
      <div className="space-y-3">
        {cases.map((c) => (
          <CaseCard key={c.id} c={c} onAction={(to) => setAction({ c, to })} />
        ))}
      </div>
      {action && (
        <TransitionModal
          c={action.c}
          to={action.to}
          onClose={() => setAction(null)}
          onDone={() => {
            setAction(null);
            onChanged();
          }}
        />
      )}
    </>
  );
}

function CaseCard({ c, onAction }: { c: CaseWithBooking; onAction: (to: GuaranteeStatus) => void }) {
  const { lang, t } = useT();
  const b = c.booking;
  const next = allowedNextStatuses(c.status);
  const lastNote = c.notes[c.notes.length - 1];

  return (
    <Card className="space-y-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-bold text-brand-800">{c.bookingCode}</span>
            <Badge tone={statusTone(c.status)} dot>
              {statusLabel(c.status, t)}
            </Badge>
            <Badge tone={c.cause === "force_majeure" ? "warning" : "neutral"}>
              {c.cause === "force_majeure" ? <CloudLightning className="h-3 w-3" /> : <Plane className="h-3 w-3" />}
              {c.cause === "force_majeure" ? t("งดเดินเรือ", "Sailings suspended") : t("ไฟลต์ดีเลย์", "Flight delay")}
            </Badge>
          </div>
          <p className="mt-1 truncate text-base font-semibold text-slate-900">
            {b?.contact.name ?? "—"}
            {b && (
              <span className="ml-2 inline-flex items-center gap-1 text-sm font-normal text-slate-500">
                <Users className="h-3.5 w-3.5" />
                {b.quote.pax}
              </span>
            )}
          </p>
        </div>
        {b?.contact.phone && (
          <a href={`tel:${b.contact.phone}`} className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-brand-800">
            {t("โทร", "Call")} {b.contact.phone}
          </a>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        <Info
          label={t("ไฟลต์", "Flight")}
          value={`${c.flightCode} · ${c.scheduledArrival}${c.revisedArrival ? ` → ${c.revisedArrival}` : ""}`}
        />
        <Info label={t("เรือเดิม", "Booked boat")} value={`${c.originalBoat}${b ? ` · ${fmtDate(b.date, lang)}` : ""}`} />
        <Info
          label={t("เรือใหม่", "New boat")}
          value={c.newBoat ? `${c.newBoat} · ${c.newBoatDate ? fmtDate(c.newBoatDate, lang) : ""}` : "—"}
        />
        <Info
          label={t("ที่พัก / ต้นทุน", "Overnight / cost")}
          value={
            c.overnight
              ? `${c.overnight.partnerName} ×${c.overnight.rooms} · ${thb(c.costAbsorbed)}`
              : c.costAbsorbed
                ? thb(c.costAbsorbed)
                : "—"
          }
        />
      </div>

      {lastNote && (
        <p className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
          <span className="font-semibold">{lastNote.by}</span> · {fmtDateTime(lastNote.at, lang)} — {lastNote.text}
        </p>
      )}

      {next.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {next.map((s) => (
            <Button
              key={s}
              size="md"
              variant={s === "rebooked" || s === "overnight_provided" ? "primary" : "outline"}
              onClick={() => onAction(s)}
            >
              {s === "rebooked" && <Ship className="h-4 w-4" />}
              {s === "overnight_provided" && <BedDouble className="h-4 w-4" />}
              {s === "force_majeure" && <CloudLightning className="h-4 w-4" />}
              {s === "resolved" && <CheckCircle2 className="h-4 w-4" />}
              {statusLabel(s, t)}
            </Button>
          ))}
        </div>
      )}
    </Card>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg border border-slate-100 px-2.5 py-1.5">
      <p className="text-[11px] text-slate-500">{label}</p>
      <p className="truncate font-medium text-slate-900">{value}</p>
    </div>
  );
}

function TransitionModal({ c, to, onClose, onDone }: { c: CaseWithBooking; to: GuaranteeStatus; onClose: () => void; onDone: () => void }) {
  const { t } = useT();
  const toast = useToast();
  const needsBoat = to === "rebooked" || to === "overnight_provided";
  const isOvernight = to === "overnight_provided";
  const capped = seatooPaysAccommodation(c.cause);
  const baseDate = c.booking?.date ?? bangkokToday();

  const [newBoat, setNewBoat] = useState(c.newBoat ?? BOAT_TIMES[0] ?? "");
  const [newBoatDate, setNewBoatDate] = useState(c.newBoatDate ?? (isOvernight ? addDays(baseDate, 1) : baseDate));
  const [partnerName, setPartnerName] = useState(c.overnight?.partnerName ?? "");
  const [rooms, setRooms] = useState(String(c.overnight?.rooms ?? 1));
  const [cost, setCost] = useState(String(c.overnight?.costPerRoom ?? ""));
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const costNum = Number(cost);
  const overCap = isOvernight && capped && cost !== "" && costNum > OVERNIGHT_CAP_PER_ROOM;
  const invalid =
    (needsBoat && (!newBoat || !newBoatDate)) ||
    (isOvernight && (!partnerName.trim() || !(Number(rooms) >= 1) || cost === "" || !(costNum >= 0) || overCap));

  async function submit() {
    setBusy(true);
    try {
      const body: Record<string, unknown> = { status: to };
      if (note.trim()) body.note = note.trim();
      if (needsBoat) {
        body.newBoat = newBoat;
        body.newBoatDate = newBoatDate;
      }
      if (isOvernight) body.overnight = { partnerName: partnerName.trim(), rooms: Number(rooms), costPerRoom: costNum };
      const res = await fetch(`/api/v1/ops/guarantee-cases/${encodeURIComponent(c.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        toast("error", apiErrorText(d.error, t));
        return;
      }
      toast("success", `${c.bookingCode} → ${statusLabel(to, t)}`);
      onDone();
    } catch {
      toast("error", t("สัญญาณขาด — ลองใหม่อีกครั้ง", "No connection — try again"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={`${c.bookingCode} → ${statusLabel(to, t)}`}>
      <div className="space-y-4">
        {needsBoat && (
          <div className="grid grid-cols-2 gap-3">
            <Field label={t("รอบเรือใหม่", "New boat")}>
              <Select value={newBoat} onChange={(e) => setNewBoat(e.target.value)}>
                {BOAT_TIMES.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t("วันที่เรือ", "Boat date")}>
              <Input type="date" value={newBoatDate} onChange={(e) => setNewBoatDate(e.target.value)} />
            </Field>
          </div>
        )}

        {isOvernight && (
          <>
            <Field label={t("ที่พักพาร์ทเนอร์ใกล้ท่าเรือ", "Partner accommodation near the pier")}>
              <Input value={partnerName} onChange={(e) => setPartnerName(e.target.value)} placeholder="Pak Bara Guesthouse" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("จำนวนห้อง", "Rooms")}>
                <Input type="number" inputMode="numeric" min={1} value={rooms} onChange={(e) => setRooms(e.target.value)} />
              </Field>
              <Field
                label={t("ราคา/ห้อง (฿)", "Cost per room (THB)")}
                error={
                  overCap
                    ? t(`ไม่เกิน ${OVERNIGHT_CAP_PER_ROOM.toLocaleString()}฿`, `Max ${OVERNIGHT_CAP_PER_ROOM.toLocaleString()} THB`)
                    : undefined
                }
              >
                <Input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={capped ? OVERNIGHT_CAP_PER_ROOM : undefined}
                  value={cost}
                  invalid={overCap}
                  onChange={(e) => setCost(e.target.value)}
                />
              </Field>
            </div>
            <p className="flex items-start gap-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {capped
                ? t(
                    `ไฟลต์ดีเลย์: SEATOO จ่ายค่าห้อง ไม่เกิน ${OVERNIGHT_CAP_PER_ROOM.toLocaleString()}฿/ห้อง`,
                    `Flight delay: SEATOO pays the room, max ${OVERNIGHT_CAP_PER_ROOM.toLocaleString()} THB per room`,
                  )
                : t("เหตุสุดวิสัย: แขกจ่ายค่าที่พักเอง — SEATOO ย้ายเรือให้ฟรี", "Force majeure: guest pays accommodation — SEATOO rebooks for free")}
            </p>
          </>
        )}

        <Field label={t("บันทึก (ไม่บังคับ)", "Note (optional)")}>
          <Input value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>

        <div className="flex gap-2">
          <Button variant="outline" block onClick={onClose}>
            {t("ยกเลิก", "Cancel")}
          </Button>
          <Button block loading={busy} disabled={invalid || busy} onClick={submit}>
            {t("ยืนยัน", "Confirm")}
          </Button>
        </div>
      </div>
    </Modal>
  );
}

/** Header row with reload for a case section. */
export function CasesHeader({
  title,
  count,
  loading,
  onReload,
}: {
  title: string;
  count?: number;
  loading: boolean;
  onReload: () => void;
}) {
  const { t } = useT();
  return (
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
        <AlertTriangle className="h-4 w-4 text-amber-600" />
        {title}
        {count !== undefined && <Badge tone={count > 0 ? "danger" : "success"}>{count}</Badge>}
      </h2>
      <Button size="sm" variant="ghost" loading={loading} onClick={onReload} aria-label={t("รีเฟรช", "Refresh")}>
        <RefreshCw className="h-4 w-4" />
        {t("รีเฟรช", "Refresh")}
      </Button>
    </div>
  );
}

/** Sort: at_risk first, then force_majeure, then by booking date. */
export function useSortedCases(cases: CaseWithBooking[] | null) {
  return useMemo(() => {
    const rank: Record<GuaranteeStatus, number> = {
      at_risk: 0,
      force_majeure: 1,
      rebooked: 2,
      overnight_provided: 3,
      on_track: 4,
      resolved: 5,
    };
    return [...(cases ?? [])].sort(
      (a, b) => rank[a.status] - rank[b.status] || (a.booking?.date ?? "").localeCompare(b.booking?.date ?? ""),
    );
  }, [cases]);
}
