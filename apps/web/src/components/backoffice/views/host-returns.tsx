"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, MessageCircle, Phone, RefreshCw, Ship } from "lucide-react";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { label } from "@seatoo/design-tokens";
import { fmtDate } from "@seatoo/domain/format";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Card, cn } from "@/components/shared/ui";
import { apiErrorText } from "@/components/backoffice/status";
import {
  applyConfirmed,
  bangkokDate,
  fetchReturns,
  postReturnBoat,
  reminderFailedLabel,
  returnBoatOptions,
  returnRowState,
  returnStateLabel,
  returnsSummaryText,
  whatsappHref,
  type ReturnsResponse,
} from "@/components/backoffice/returns";

const BOAT_OPTIONS = returnBoatOptions();

/**
 * P-18 · "Going back" — guests returning Koh Lipe → Pak Bara. Tomorrow by default: the Host confirms
 * each guest's boat the day before and calls anyone whose WhatsApp reminder didn't go out.
 */
export function HostReturns() {
  const { lang, t } = useT();
  const [offset, setOffset] = useState<0 | 1>(1);
  const date = bangkokDate(offset);
  const [data, setData] = useState<ReturnsResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const reload = useCallback(async () => {
    setLoading(true);
    const r = await fetchReturns(date);
    setLoading(false);
    if (r.ok) {
      setError(null);
      setData(r.data);
    } else setError(r.error);
  }, [date]);

  useEffect(() => {
    setData(null);
    reload();
  }, [reload]);

  const shown = data && data.date === date ? data : null;
  const s = shown?.summary;

  return (
    <section className="space-y-3" data-testid="host-returns" aria-labelledby="host-returns-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="host-returns-title" className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Ship className="h-5 w-5 -scale-x-100 text-brand-700" />
          {t("ขากลับ", "Going back")}
          <span className="text-sm font-normal text-slate-500">{t("หลีเป๊ะ → ปากบารา", "Koh Lipe → Pak Bara")}</span>
        </h2>
        <Button size="sm" variant="ghost" loading={loading} onClick={reload}>
          <RefreshCw className="h-4 w-4" />
          {t("รีเฟรช", "Refresh")}
        </Button>
      </div>

      <div className="flex items-center gap-2" role="group" aria-label={t("วันที่กลับ", "Return day")}>
        <Button size="sm" variant={offset === 0 ? "primary" : "outline"} aria-pressed={offset === 0} onClick={() => setOffset(0)}>
          {t("กลับวันนี้", "Back today")}
        </Button>
        <Button size="sm" variant={offset === 1 ? "primary" : "outline"} aria-pressed={offset === 1} onClick={() => setOffset(1)}>
          {t("กลับพรุ่งนี้", "Back tomorrow")}
        </Button>
        <span className="ml-auto text-sm text-slate-600">{fmtDate(date, lang, { weekday: true })}</span>
      </div>

      <div className="grid grid-cols-4 gap-2 text-center">
        <Count label={t("การจอง", "Bookings")} value={s?.bookings} />
        <Count label={t("ผู้โดยสาร", "Pax")} value={s?.pax} />
        <Count label={returnStateLabel("unchosen", lang)} value={s?.unchosen} warn testId="returns-unchosen" />
        <Count label={t("ยังไม่ยืนยัน", "Not confirmed")} value={s?.unconfirmed} warn testId="returns-unconfirmed" />
      </div>
      {s && <p className="sr-only">{returnsSummaryText(s, lang)}</p>}

      {error && (
        <Card className="flex items-center gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <span className="flex-1">{apiErrorText(error, lang)}</span>
          <Button size="sm" variant="outline" onClick={reload}>
            {label("action.retry", lang)}
          </Button>
        </Card>
      )}

      {!shown && !error ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : shown && shown.bookings.length === 0 ? (
        <Card className="p-5 text-sm text-slate-600" data-testid="returns-empty">
          {t("ไม่มีแขกกลับในวันนี้", "Nobody is going back on this day.")}
        </Card>
      ) : shown ? (
        <Card className="divide-y divide-slate-100 overflow-hidden">
          {shown.bookings.map((b) => (
            <ReturnRow key={b.code} booking={b} onUpdated={(nb) => setData((d) => (d ? applyConfirmed(d, nb) : d))} />
          ))}
        </Card>
      ) : null}
    </section>
  );
}

function Count({ label, value, warn, testId }: { label: string; value?: number; warn?: boolean; testId?: string }) {
  const hot = warn && (value ?? 0) > 0;
  return (
    <div
      className={cn("rounded-xl border px-1 py-2", hot ? "border-amber-300 bg-amber-50" : "border-slate-200 bg-white")}
      data-testid={testId}
    >
      <p className={cn("text-xl font-bold tabular", hot ? "text-amber-800" : "text-slate-900")}>{value ?? "…"}</p>
      <p className="text-[11px] leading-tight text-slate-600">{label}</p>
    </div>
  );
}

function ReturnRow({ booking: b, onUpdated }: { booking: ConciergeBooking; onUpdated: (b: ConciergeBooking) => void }) {
  const { lang, t } = useT();
  const toast = useToast();
  const st = returnRowState(b);
  const [pick, setPick] = useState<string | null>(st.boat);
  const [pending, setPending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => setPick(st.boat), [st.boat]);

  const phone = b.contact.whatsapp || b.contact.phone;
  const wa = whatsappHref(phone);

  async function confirm() {
    if (!pick) return;
    setPending(true);
    setErr(null);
    const r = await postReturnBoat(b.code, pick);
    setPending(false);
    if (r.ok) {
      onUpdated(r.data.booking);
      toast("success", `${b.code} · ${pick} ✓`);
    } else setErr(r.error);
  }

  const stateCls =
    st.state === "confirmed"
      ? "border-emerald-200 bg-emerald-50 text-emerald-800"
      : st.state === "unconfirmed"
        ? "border-amber-200 bg-amber-50 text-amber-800"
        : "border-slate-200 bg-slate-100 text-slate-700";

  return (
    <div className="space-y-3 px-4 py-4" data-testid="return-row" data-code={b.code} data-state={st.state}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-base font-semibold text-slate-900">
            {b.contact.name}{" "}
            <span className="text-sm font-normal text-slate-500">
              · {b.quote.pax} {t("ท่าน", "pax")}
            </span>
          </p>
          <p className="text-sm text-slate-600">
            <span className="font-mono">{b.code}</span>
          </p>
        </div>
        <span className="shrink-0 rounded-lg bg-brand-50 px-2 py-1 text-center text-sm font-bold text-brand-800" data-testid="return-boat">
          {st.boat ?? "—"}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
        <span className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5", stateCls)} data-testid="return-state">
          {st.state === "confirmed" && <CheckCircle2 className="h-3.5 w-3.5" />}
          {returnStateLabel(st.state, lang)}
          {st.confirmedBy && <span className="font-normal">· {st.confirmedBy}</span>}
        </span>
        {st.reminderFailed && (
          <span
            className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-50 px-2 py-0.5 text-red-800"
            data-testid="return-reminder-failed"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {reminderFailedLabel(lang)}
          </span>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2">
        <a
          href={`tel:${b.contact.phone}`}
          className={cn(
            "inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border text-sm font-semibold",
            st.reminderFailed ? "border-red-500 bg-red-600 text-white" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50",
          )}
        >
          <Phone className="h-4 w-4" />
          {t("โทร", "Call")} {b.contact.phone}
        </a>
        {wa ? (
          <a
            href={wa}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-50"
          >
            <MessageCircle className="h-4 w-4" />
            WhatsApp
          </a>
        ) : (
          <span />
        )}
      </div>

      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label={t(`รอบเรือขากลับ ${b.code}`, `Return boat ${b.code}`)}>
        {BOAT_OPTIONS.map((o) => (
          <button
            key={o.boat}
            type="button"
            role="radio"
            aria-checked={pick === o.boat}
            disabled={pending}
            onClick={() => setPick(o.boat)}
            className={cn(
              "flex min-h-[56px] flex-col items-center justify-center rounded-xl border-2 px-1 py-1.5 text-base font-bold transition",
              pick === o.boat
                ? "border-brand-600 bg-brand-50 text-brand-900"
                : "border-slate-300 bg-white text-slate-800 hover:border-brand-400",
            )}
          >
            {o.boat}
            <span className="text-[10px] font-normal leading-tight text-slate-500">{o.flights.join(" ")}</span>
          </button>
        ))}
      </div>

      <Button block loading={pending} disabled={!pick || pending} onClick={confirm} data-testid="return-confirm">
        {pending
          ? t("กำลังส่ง…", "Sending…")
          : st.state === "confirmed" && pick === st.boat
            ? t("ยืนยันอีกครั้ง", "Confirm again")
            : `${label("action.confirm", lang)} ${pick ?? ""}`.trim()}
      </Button>
      {err && (
        <p className="text-sm text-red-700" role="alert">
          {apiErrorText(err, lang)}
        </p>
      )}
    </div>
  );
}
