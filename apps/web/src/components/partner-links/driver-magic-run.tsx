"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Ban, CarFront, CheckCircle2, Loader2, MapPin, Navigation, Phone, Plane, Ship } from "lucide-react";
import { SUPPORT_PHONE } from "@seatoo/domain/contact";
import { label } from "@seatoo/design-tokens";
import { Button, Card, Skeleton } from "@/components/shared/ui";
import { ApiError, errorText, isLinkGone, partnerLinksApi, sendQueuedSteps } from "./partner-links-api";

type RunData = Awaited<ReturnType<typeof partnerLinksApi.driverMagicRun>>;

const STEPS: { event: "at_gate_4" | "picked_up" | "arrived_pier"; th: string; sub: string }[] = [
  { event: "at_gate_4", th: "1. ถึง Gate 4 รอรับแขกแล้ว", sub: "แจ้งแขกบนตั๋วและบันทึกเวลาถึงสนามบิน" },
  { event: "picked_up", th: "2. รับแขกขึ้นรถ ออกจากสนามบินแล้ว", sub: "เริ่มจับเวลาเดินทาง + เตรียมแจ้ง Host ท่าเรือล่วงหน้า 15 นาที" },
  { event: "arrived_pier", th: "3. ส่งถึงท่าเรือปากบาราแล้ว", sub: "ยิง WhatsApp ต้อนรับ Counter B + แจ้ง Pier Host อัตโนมัติ" },
];

const ORDER = ["unassigned", "assigned", "at_gate_4", "picked_up", "arrived_pier"];

type StepEvent = (typeof STEPS)[number]["event"];
type Queued = { event: StepEvent; queuedAt: string };

/** Steps tapped with no signal are kept on this phone (per link) and sent in order when it's back (R-14). */
const queueKey = (token: string) => `seatoo-driver-queue:${token}`;

function readQueue(token: string): Queued[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem(queueKey(token)) ?? "[]") as unknown;
    return Array.isArray(raw) ? (raw.filter((q) => STEPS.some((s) => s.event === q?.event)) as Queued[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(token: string, items: Queued[]) {
  try {
    if (items.length) window.localStorage.setItem(queueKey(token), JSON.stringify(items));
    else window.localStorage.removeItem(queueKey(token));
  } catch {
    /* private mode / storage full: the step just isn't kept */
  }
}

/**
 * Full-page stop when the link is gone (410, R-20): token text in TH + EN, no step buttons.
 * Exported for the unit test.
 */
export function DriverLinkGone({ code }: { code: string }) {
  return (
    <Card className="mx-auto max-w-md space-y-4 p-6 text-center" role="alert">
      <Ban className="mx-auto h-10 w-10 text-coral-500" />
      <div className="space-y-1">
        <p className="text-lg font-bold text-slate-900">{errorText(code, "th")}</p>
        <p className="text-sm text-slate-600">{errorText(code, "en")}</p>
      </div>
      <div className="space-y-0.5 text-xs text-slate-500">
        <p>ไม่ต้องกดขั้นตอนใดในลิงก์นี้อีก ถ้ามีคำถามโทรทีม SEATOO Ops</p>
        <p>No need to tap anything on this link. Questions? Call SEATOO Ops.</p>
      </div>
      <a
        href={`tel:${SUPPORT_PHONE}`}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-900 px-4 text-sm font-bold text-white shadow-card"
      >
        <Phone className="h-4 w-4" />
        โทร SEATOO Ops · Call {SUPPORT_PHONE}
      </a>
    </Card>
  );
}

/**
 * 1-tap Driver Magic Link page opened from LINE OA (Master Edition v8.0).
 * Zero login friction for local van drivers; PDPA-minimized (no guest phone, IDs or money).
 */
export function DriverMagicRun({ token }: { token: string }) {
  const [data, setData] = useState<RunData | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [toast, setToast] = useState("");
  const [queued, setQueued] = useState<Queued[]>([]);
  /** R-20: 410 code (`link_replaced` / `booking_cancelled`) — the link is dead, show the stop page. */
  const [gone, setGone] = useState<string | null>(null);
  const goneRef = useRef(false);

  const markGone = useCallback(
    (code: string) => {
      goneRef.current = true;
      writeQueue(token, []);
      setQueued([]);
      setGone(code);
    },
    [token],
  );

  const load = useCallback(async () => {
    try {
      setData(await partnerLinksApi.driverMagicRun(token));
      setError("");
    } catch (e) {
      if (isLinkGone(e)) markGone(e.code);
      else setError(e instanceof ApiError ? e.code : "server_error");
    }
  }, [token, markGone]);

  /** Send queued steps in order. Stops at the first network error; on 410 drops them all (R-20). */
  const flush = useCallback(async () => {
    if (goneRef.current) return;
    const items = readQueue(token);
    if (!items.length) return;
    const res = await sendQueuedSteps(
      items,
      (q) => partnerLinksApi.driverMagicEvent({ magicToken: token, event: q.event, at: q.queuedAt }),
      (left) => writeQueue(token, left),
    );
    if (res.gone) return markGone(res.gone);
    setQueued(res.left);
    if (!res.left.length) {
      setToast("ส่งขั้นที่บันทึกไว้ตอนไม่มีสัญญาณแล้ว");
      await load();
    }
  }, [token, load, markGone]);

  useEffect(() => {
    setQueued(readQueue(token));
    load().then(flush);
    const retry = () => void flush();
    window.addEventListener("online", retry);
    const timer = window.setInterval(retry, 20_000);
    return () => {
      window.removeEventListener("online", retry);
      window.clearInterval(timer);
    };
  }, [token, load, flush]);

  async function tap(event: StepEvent) {
    setBusy(event);
    setToast("");
    if (readQueue(token).length) {
      // Earlier steps are still waiting: keep the order, queue this one behind them.
      const items = [...readQueue(token), { event, queuedAt: new Date().toISOString() }];
      writeQueue(token, items);
      setQueued(items);
      setToast("บันทึกไว้ในเครื่องแล้ว จะส่งให้อัตโนมัติเมื่อมีสัญญาณ");
      setBusy(null);
      void flush();
      return;
    }
    try {
      const res = await partnerLinksApi.driverMagicEvent({ magicToken: token, event });
      setToast(
        event === "arrived_pier"
          ? res.pierWelcomeSent
            ? "บันทึกถึงท่าเรือแล้ว + ส่ง WhatsApp Counter B ให้แขกแล้ว"
            : "บันทึกถึงท่าเรือแล้ว + แจ้ง Pier Host แล้ว"
          : "บันทึกสถานะเรียบร้อยแล้ว",
      );
      await load();
    } catch (e) {
      if (isLinkGone(e)) {
        markGone(e.code);
      } else if (e instanceof ApiError && e.code === "network_error") {
        const items = [...readQueue(token), { event, queuedAt: new Date().toISOString() }];
        writeQueue(token, items);
        setQueued(items);
        setToast("ไม่มีสัญญาณ — บันทึกไว้ในเครื่องแล้ว จะส่งให้อัตโนมัติเมื่อมีสัญญาณ");
      } else {
        setToast(errorText(e instanceof ApiError ? e.code : "server_error", "th"));
      }
    } finally {
      setBusy(null);
    }
  }

  if (gone) return <DriverLinkGone code={gone} />;

  if (error && !data) {
    return (
      <Card className="mx-auto max-w-md space-y-3 p-6 text-center">
        <p className="text-sm font-semibold text-slate-800">{errorText(error, "th")}</p>
        <p className="text-xs text-slate-500">ขอลิงก์รอบงานใหม่จากทีม SEATOO Ops ทาง LINE</p>
      </Card>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-md space-y-4" aria-busy="true">
        <Card className="overflow-hidden">
          <div className="bg-brand-900/90 p-5 space-y-2">
            <Skeleton className="h-3 w-40 bg-white/15" />
            <Skeleton className="h-8 w-32 bg-white/20" />
            <Skeleton className="h-4 w-48 bg-white/15" />
          </div>
          <div className="grid grid-cols-3 divide-x divide-stone-hairline p-4">
            <Skeleton className="mx-auto h-10 w-14" />
            <Skeleton className="mx-auto h-10 w-14" />
            <Skeleton className="mx-auto h-10 w-14" />
          </div>
        </Card>
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-16 w-full rounded-xl" />
      </div>
    );
  }

  // A step saved offline counts as done here (it is on its way), so the driver can carry on.
  const currentIdx = Math.max(ORDER.indexOf(data.dispatch.status), ...queued.map((q) => ORDER.indexOf(q.event)));

  return (
    <div className="mx-auto max-w-md space-y-4">
      <Card className="overflow-hidden">
        <div className="bg-brand-900 p-5 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">SEATOO Auto-Dispatch · รอบงานคนขับ</p>
          <p className="mt-1 font-mono text-2xl font-bold">{data.code}</p>
          <p className="mt-1 text-sm text-brand-100">
            แขก: <span className="font-semibold text-white">{data.leadName}</span> · {data.pax} ท่าน
          </p>
        </div>

        <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100 text-center text-xs">
          <div className="p-3">
            <Plane className="mx-auto h-4 w-4 text-brand-700" />
            <p className="mt-1 text-slate-500">{data.flight.code}</p>
            <p className="font-mono text-sm font-bold text-slate-900">{data.flight.scheduledArrival}</p>
          </div>
          <div className="p-3">
            <MapPin className="mx-auto h-4 w-4 text-brand-700" />
            <p className="mt-1 text-slate-500">จุดรับ</p>
            <p className="text-sm font-bold text-slate-900">{data.dispatch.pickupPoint}</p>
          </div>
          <div className="p-3">
            <Ship className="mx-auto h-4 w-4 text-brand-700" />
            <p className="mt-1 text-slate-500">เรือปากบารา</p>
            <p className="font-mono text-sm font-bold text-slate-900">{data.boat}</p>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 px-5 py-3 text-xs text-slate-600">
          <span className="flex items-center gap-1.5 font-medium text-slate-800">
            <CarFront className="h-4 w-4 text-brand-700" />
            {data.dispatch.driverName} · {data.dispatch.vanPlate}
          </span>
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-semibold text-brand-800">
            {label(`dispatch.${data.dispatch.status}`, "th")}
          </span>
        </div>
      </Card>

      <div className="space-y-3">
        {STEPS.map((s) => {
          const stepIdx = ORDER.indexOf(s.event);
          const done = currentIdx >= stepIdx;
          const waiting = queued.some((q) => q.event === s.event);
          return (
            <Button
              key={s.event}
              block
              size="lg"
              variant={done ? "outline" : "primary"}
              disabled={busy !== null || done}
              onClick={() => tap(s.event)}
              className="h-auto flex-col items-start gap-1 py-4 text-left"
            >
              <span className="flex items-center gap-2 text-base font-bold">
                {done && <CheckCircle2 className="h-5 w-5 text-emerald-600" />}
                {busy === s.event && <Loader2 className="h-4 w-4 animate-spin" />}
                {s.th}
              </span>
              <span className={`text-xs font-normal ${done ? "text-slate-500" : "text-white/85"}`}>
                {waiting ? "บันทึกในเครื่องแล้ว · รอส่งเมื่อมีสัญญาณ" : s.sub}
              </span>
            </Button>
          );
        })}
      </div>

      {toast && (
        <div className="animate-toast rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-center text-sm font-medium text-emerald-900">
          {toast}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5 pt-2">
        <a
          href="https://maps.google.com/?q=Hat+Yai+International+Airport+Gate+4"
          target="_blank"
          rel="noreferrer"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-stone-hairline bg-white px-3 text-xs font-semibold text-brand-800 shadow-card transition hover:bg-linen"
        >
          <Navigation className="h-4 w-4 text-brand-700" />
          แผนที่ Gate 4 (HDY)
        </a>
        <a
          href={`tel:${SUPPORT_PHONE}`}
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-stone-hairline bg-white px-3 text-xs font-semibold text-brand-800 shadow-card transition hover:bg-linen"
        >
          <Phone className="h-4 w-4 text-coral-500" />
          โทร SEATOO Ops
        </a>
      </div>
    </div>
  );
}
