"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Anchor, Calendar, CheckCircle2, Clock, Loader2, MapPin, Phone, ShieldCheck, Users } from "lucide-react";
import { SUPPORT_PHONE } from "@seatoo/domain/contact";
import type { LText } from "@seatoo/domain/types";
import { Card, Skeleton } from "@/components/shared/ui";
import { errorText } from "./partner-links-api";

/** R-19 codes the operator link can answer with; shown in TH + EN from `@seatoo/design-tokens`. */
const TOKEN_ERRORS = ["link_expired", "voucher_not_redeemable"];
const bilingual = (code: string) => `${errorText(code, "th")} · ${errorText(code, "en")}`;

interface OperatorRunPayload {
  voucherCode: string;
  orderCode: string;
  kind: "transfer" | "activity" | "stay";
  color: "navy" | "teal" | "sand";
  status: "issued" | "redeemed" | "cancelled";
  operatorStatus: "pending_ack" | "accepted" | "picked_up" | "completed";
  title: LText;
  optionName: LText;
  date: string;
  pax: number;
  guestFirstName: string;
  meetingPoint: LText;
  meetingTime: string;
  operatorAcceptedAt?: string;
  pickedUpAt?: string;
  redeemedAt?: string;
}

const STEPS: Array<{
  action: "accept" | "picked_up" | "redeem";
  doneWhen: Array<OperatorRunPayload["operatorStatus"]>;
  th: string;
  sub: string;
}> = [
  {
    action: "accept",
    doneWhen: ["accepted", "picked_up", "completed"],
    th: "1. รับงานทริปนี้แล้ว (Accept Job)",
    sub: "ยืนยันว่าเรือ/ทีมงานพร้อมรับแขกตามเวลานัด และปิดการแจ้งเตือน SLA",
  },
  {
    action: "picked_up",
    doneWhen: ["picked_up", "completed"],
    th: "2. รับแขกขึ้นเรือ / เช็กอินแล้ว (Boarded)",
    sub: "บันทึกเวลาออกเดินทางและแจ้งทีม Ops ทราบอัตโนมัติ",
  },
  {
    action: "redeem",
    doneWhen: ["completed"],
    th: "3. ยืนยันบริการสำเร็จ · ปลดล็อกโอนเงิน T+1",
    sub: "ประทับตรา REDEEMED ✓ บนบัตร QR ของแขก และปลดล็อกยอดโอนเงินเข้าบัญชีวันถัดไป",
  },
];

/**
 * 1-tap LINE Magic Link page for local longtail captains & dive operators (SEATOO v10.1 Phase 3).
 * Zero login friction, sunlight-friendly high contrast, and PDPA-minimized (lead guest first name only).
 */
export function OperatorMagicRun({ token }: { token: string }) {
  const [run, setRun] = useState<OperatorRunPayload | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [feedback, setFeedback] = useState("");
  const [feedbackBad, setFeedbackBad] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/v1/operator/magic/${encodeURIComponent(token)}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data?.run) {
        setError(TOKEN_ERRORS.includes(data?.error) ? bilingual(data.error) : "ไม่พบใบงานนี้ หรือลิงก์หมดอายุแล้ว");
        return;
      }
      setRun(data.run as OperatorRunPayload);
      setError("");
    } catch {
      setError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง");
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  async function tap(action: "accept" | "picked_up" | "redeem") {
    setBusy(action);
    setFeedback("");
    setFeedbackBad(false);
    try {
      const res = await fetch(`/api/v1/operator/magic/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.run) {
        if (res.status === 410) {
          // R-19: link expired — full-page stop, no more buttons.
          setRun(null);
          setError(bilingual(TOKEN_ERRORS.includes(data?.error) ? data.error : "link_expired"));
          return;
        }
        setFeedbackBad(true);
        setFeedback(TOKEN_ERRORS.includes(data?.error) ? bilingual(data.error) : "อัปเดตไม่สำเร็จ กรุณาลองใหม่");
        return;
      }
      setRun(data.run as OperatorRunPayload);
      setFeedback(
        action === "redeem"
          ? "ตัดสิทธิ์ QR สำเร็จ (REDEEMED ✓) ปลดล็อกโอนเงิน T+1 เข้าบัญชีพาร์ทเนอร์เรียบร้อยแล้ว!"
          : action === "picked_up"
            ? "บันทึกเวลารับแขกขึ้นเรือเรียบร้อยแล้ว!"
            : "ยืนยันรับงานเรียบร้อยแล้ว! ขอบคุณครับกัปตัน",
      );
    } catch {
      setFeedbackBad(true);
      setFeedback("เครือข่ายขัดข้อง กรุณากดลองใหม่อีกครั้ง");
    } finally {
      setBusy(null);
    }
  }

  if (error && !run) {
    return (
      <Card className="mx-auto max-w-md space-y-3 p-6 text-center">
        <p className="text-base font-bold text-slate-900">{error}</p>
        <p className="text-xs text-slate-500">ขอลิงก์งานใหม่จากทีม SEATOO Ops ทาง LINE OA ได้ทันที</p>
      </Card>
    );
  }

  if (!run) {
    return (
      <div className="mx-auto max-w-md space-y-4">
        <Skeleton className="h-44 w-full rounded-3xl" />
        <Skeleton className="h-16 w-full rounded-2xl" />
        <Skeleton className="h-16 w-full rounded-2xl" />
      </div>
    );
  }

  const headerColor = run.color === "navy" ? "bg-brand-900" : run.color === "teal" ? "bg-[#0D7377]" : "bg-[#9A6329]";

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Card className="overflow-hidden rounded-3xl border border-stone-hairline shadow-pop">
        <div className={`${headerColor} p-6 text-white`}>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-extrabold">
              <Anchor className="h-3.5 w-3.5" />
              SEATOO CAPTAIN MAGIC LINK
            </span>
            <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-[11px] font-extrabold text-brand-900">
              {run.voucherCode}
            </span>
          </div>
          <h1 className="mt-3 text-xl font-extrabold leading-snug">{run.title.th}</h1>
          <p className="mt-1 text-xs text-white/85">{run.optionName.th}</p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-stone-hairline border-b border-stone-hairline bg-linen p-4 text-center">
          <div>
            <p className="text-[11px] font-semibold text-neutral-500">วันที่</p>
            <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-extrabold text-brand-900">
              <Calendar className="h-3.5 w-3.5 text-brand-700" />
              {run.date.slice(5)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500">เวลานัด</p>
            <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-extrabold text-brand-900">
              <Clock className="h-3.5 w-3.5 text-brand-700" />
              {run.meetingTime}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-neutral-500">จำนวนแขก</p>
            <p className="mt-0.5 flex items-center justify-center gap-1 text-sm font-extrabold text-brand-900">
              <Users className="h-3.5 w-3.5 text-brand-700" />
              {run.pax} ท่าน
            </p>
          </div>
        </div>

        <div className="space-y-2.5 p-5 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-neutral-500">ชื่อแขกหลัก (PDPA)</span>
            <span className="font-extrabold text-brand-900">คุณ {run.guestFirstName}</span>
          </div>
          <div className="flex items-start gap-2 rounded-xl bg-linen p-3 text-xs text-neutral-700">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
            <span>
              <strong>จุดรับแขก:</strong> {run.meetingPoint.th}
            </span>
          </div>
        </div>
      </Card>

      {feedback &&
        (feedbackBad ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-bold text-amber-900"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>{feedback}</span>
          </div>
        ) : (
          <div className="flex items-start gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-xs font-bold text-emerald-900">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{feedback}</span>
          </div>
        ))}

      {/* 3 Giant 1-Tap Captain Action Buttons */}
      <div className="space-y-3">
        {STEPS.map((step) => {
          const isDone = step.doneWhen.includes(run.operatorStatus);
          const isLoading = busy === step.action;
          return (
            <button
              key={step.action}
              type="button"
              disabled={isDone || busy !== null}
              onClick={() => tap(step.action)}
              className={`flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
                isDone
                  ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                  : step.action === "redeem"
                    ? "border-coral-500 bg-coral-600 text-white shadow-card hover:bg-coral-700"
                    : "border-brand-900 bg-brand-900 text-white shadow-card hover:bg-brand-800"
              } disabled:opacity-90`}
            >
              <div>
                <p className="text-sm font-extrabold">{step.th}</p>
                <p className={`mt-0.5 text-xs ${isDone ? "text-emerald-700" : "text-white/80"}`}>{step.sub}</p>
              </div>
              {isLoading ? (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin" />
              ) : isDone ? (
                <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              ) : (
                <ShieldCheck className="h-5 w-5 shrink-0 opacity-90" />
              )}
            </button>
          );
        })}
      </div>

      <div className="rounded-2xl border border-stone-hairline bg-white p-4 text-center text-xs text-neutral-600">
        <p>ติดปัญหาหน้างานหรือสภาพอากาศไม่เอื้ออำนวย โทรทีม SEATOO Ops ทันที</p>
        <a href={`tel:${SUPPORT_PHONE}`} className="mt-2 inline-flex items-center gap-1.5 font-extrabold text-brand-900 hover:underline">
          <Phone className="h-3.5 w-3.5" />
          {SUPPORT_PHONE}
        </a>
      </div>
    </div>
  );
}
