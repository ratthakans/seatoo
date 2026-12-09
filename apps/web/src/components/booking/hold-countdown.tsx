"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { toneOf } from "@seatoo/design-tokens";
import { useT } from "@/components/shared/providers";

type Left = { expired: boolean; text: string } | null;

function format(totalSeconds: number): Left {
  if (totalSeconds <= 0) return { expired: true, text: "0:00" };
  const total = Math.ceil(totalSeconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return { expired: false, text: h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}` };
}

/** Time left on the seat hold from `holdExpiresAt` and a clock. Fallback only — prefer `holdLeftFromServer`. */
export function holdLeft(expiresAt: string | undefined, now: number): Left {
  if (!expiresAt) return null;
  const end = Date.parse(expiresAt);
  if (!Number.isFinite(end)) return null;
  return format((end - now) / 1000);
}

/**
 * A2: time left from the server's `holdSecondsLeft` minus the time that passed since we received it
 * (`elapsedMs`, measured with a monotonic timer). The phone's wall clock is never used, so a phone set
 * to the wrong time still shows the right countdown. Display only — the API decides when the hold lapses.
 */
export function holdLeftFromServer(secondsLeft: number | undefined, elapsedMs: number): Left {
  if (typeof secondsLeft !== "number" || !Number.isFinite(secondsLeft)) return null;
  return format(secondsLeft - Math.max(0, elapsedMs) / 1000);
}

const monotonicNow = () => (typeof performance !== "undefined" ? performance.now() : Date.now());

/**
 * R-22 pay step: "Pay within 14:32 to keep your seats". Counts down from `secondsLeft` (A2: server clock);
 * re-syncs whenever the booking is fetched again (`syncKey` changes). When it reaches zero `onExpired` runs —
 * the API reports the booking as `cancelled` / `payment_timeout` once the hold has passed.
 */
export function HoldCountdown({
  secondsLeft,
  expiresAt,
  syncKey,
  onExpired,
}: {
  /** `booking.holdSecondsLeft` from the API. */
  secondsLeft?: number;
  /** Older API answers without `holdSecondsLeft` only. */
  expiresAt?: string;
  /** Anything that changes on every refetch (e.g. the booking object) — restarts the count from `secondsLeft`. */
  syncKey?: unknown;
  onExpired?: () => void;
}) {
  const { t } = useT();
  const [base, setBase] = useState<{ seconds: number; at: number } | null>(null);
  const [tick, setTick] = useState<number | null>(null);

  useEffect(() => {
    setBase(typeof secondsLeft === "number" ? { seconds: secondsLeft, at: monotonicNow() } : null);
    setTick(monotonicNow());
  }, [secondsLeft, syncKey]);

  useEffect(() => {
    const id = window.setInterval(() => setTick(monotonicNow()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const left =
    tick === null
      ? null
      : base
        ? holdLeftFromServer(base.seconds, tick - base.at)
        : typeof secondsLeft === "number"
          ? null // waiting for the first sync
          : holdLeft(expiresAt, Date.now());
  const expired = !!left?.expired;
  useEffect(() => {
    if (expired) onExpired?.();
  }, [expired, onExpired]);

  if (!left) return null;
  const color = expired ? toneOf("booking", "pending_payment") : undefined;
  return (
    <p
      role="timer"
      aria-live="off"
      data-testid="hold-countdown"
      className={`flex items-center gap-2 rounded-xl p-3 text-sm ${expired ? "border bg-white" : "bg-brand-50 text-brand-900"}`}
      style={color ? { color, borderColor: color } : undefined}
    >
      <Timer className="h-4 w-4 shrink-0" />
      {expired ? (
        <span>{t("หมดเวลากันที่นั่งแล้ว กดรีเฟรชเพื่อดูสถานะล่าสุด", "Your seat hold has ended. Refresh to see the latest status.")}</span>
      ) : (
        <span>
          {t("ชำระเงินภายใน ", "Pay within ")}
          <span className="font-bold tabular">{left.text}</span>
          {t(" เพื่อเก็บที่นั่งของคุณไว้", " to keep your seats")}
        </span>
      )}
    </p>
  );
}
