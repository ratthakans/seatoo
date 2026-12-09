"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { useT } from "@/components/shared/providers";

/** Time left on the seat hold (`holdExpiresAt` from the API). Display only — the API decides when it lapses. */
export function holdLeft(expiresAt: string | undefined, now: number): { expired: boolean; text: string } | null {
  if (!expiresAt) return null;
  const end = Date.parse(expiresAt);
  if (!Number.isFinite(end)) return null;
  const ms = end - now;
  if (ms <= 0) return { expired: true, text: "0:00" };
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return { expired: false, text: h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}` };
}

/**
 * R-22 pay step: "Pay within 14:32 to keep your seats". When it reaches zero the guest is told to
 * refresh — the API reports the booking as `cancelled` / `payment_timeout` once the hold has passed.
 */
export function HoldCountdown({ expiresAt, onExpired }: { expiresAt?: string; onExpired?: () => void }) {
  const { t } = useT();
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const left = now === null ? null : holdLeft(expiresAt, now);
  const expired = !!left?.expired;
  useEffect(() => {
    if (expired) onExpired?.();
  }, [expired, onExpired]);

  if (!left) return null;
  return (
    <p
      role="timer"
      aria-live="off"
      data-testid="hold-countdown"
      className={`flex items-center gap-2 rounded-xl p-3 text-sm ${expired ? "bg-amber-50 text-amber-900" : "bg-brand-50 text-brand-900"}`}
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
