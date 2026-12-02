"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Plane, RefreshCw, Search, Ship, Ticket, Users, WifiOff } from "lucide-react";
import type { ConciergeStatus, PublicBooking } from "@seatoo/domain/concierge";
import { fmtDate } from "@seatoo/domain/format";
import type { User } from "@seatoo/domain/types";
import { useAuthModal, useT } from "@/components/shared/providers";
import { Badge, Button, Card, Input } from "@/components/shared/ui";

type T = (th: string, en: string) => string;

function statusBadge(s: ConciergeStatus, t: T) {
  switch (s) {
    case "confirmed":
      return (
        <Badge tone="success" dot>
          {t("ยืนยันแล้ว", "Confirmed")}
        </Badge>
      );
    case "pending_payment":
      return (
        <Badge tone="warning" dot>
          {t("รอชำระเงิน", "Awaiting payment")}
        </Badge>
      );
    case "completed":
      return (
        <Badge tone="brand" dot>
          {t("เดินทางแล้ว", "Completed")}
        </Badge>
      );
    case "cancelled":
      return (
        <Badge tone="neutral" dot>
          {t("ยกเลิก", "Cancelled")}
        </Badge>
      );
  }
}

/**
 * D-1 · Traveller: "My bookings" from GET /api/v1/me + find-a-booking-by-code.
 * Maps 1:1 to the SEATOO App "My trips" screen.
 */
export function TravelerView({ user }: { user: User }) {
  const { lang, t } = useT();
  const { openAuth } = useAuthModal();
  const [bookings, setBookings] = useState<PublicBooking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/v1/me", { cache: "no-store" });
      if (res.status === 401) {
        // Not signed in / session expired → sign-in prompt, not an error.
        setError("unauthorized");
        return;
      }
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "server_error");
        return;
      }
      setError(null);
      const list: PublicBooking[] = d.bookings ?? [];
      setBookings([...list].sort((a, b) => b.date.localeCompare(a.date)));
    } catch {
      setError("offline");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
          {t("สวัสดี", "Hello")}, {user.name}
        </p>
        <h1 className="text-2xl font-bold text-slate-900">{t("การจองของฉัน", "My bookings")}</h1>
      </div>

      <FindBookingBox t={t} />

      {error === "unauthorized" && (
        <Card className="flex items-center gap-3 p-4 text-sm text-slate-700">
          <span className="flex-1">
            {t("เซสชันหมดอายุ — กรุณาเข้าสู่ระบบอีกครั้งเพื่อดูการจองของคุณ", "You're signed out — sign in again to see your bookings.")}
          </span>
          <Button size="sm" onClick={() => openAuth("/dashboard")}>
            {t("เข้าสู่ระบบ", "Sign in")}
          </Button>
        </Card>
      )}

      {error && error !== "unauthorized" && (
        <Card className="flex items-center gap-3 border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <WifiOff className="h-5 w-5 shrink-0" />
          <span className="flex-1">
            {error === "offline" ? t("ไม่มีสัญญาณ", "No connection") : t("โหลดการจองไม่สำเร็จ", "Could not load bookings")} ({error})
          </span>
          <Button size="sm" variant="outline" onClick={load}>
            {t("ลองใหม่", "Retry")}
          </Button>
        </Card>
      )}

      {bookings === null && !error ? (
        <p className="text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
      ) : bookings === null ? null : bookings.length === 0 ? (
        <Card className="space-y-3 p-6 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-400" />
          <p className="text-sm text-slate-600">
            {t(
              "ยังไม่มีการจองในบัญชีนี้ — ถ้าจองผ่านรีสอร์ต ให้ค้นหาด้วยรหัสการจองด้านบน",
              "No bookings on this account yet — booked through your resort? Find it by code above.",
            )}
          </p>
          <Button href="/" variant="primary">
            {t("จองการเดินทาง", "Book a transfer")}
          </Button>
        </Card>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-700">
              {t(`${bookings?.length ?? 0} การจอง`, `${bookings?.length ?? 0} booking(s)`)}
            </p>
            <Button size="sm" variant="ghost" loading={loading} onClick={load}>
              <RefreshCw className="h-4 w-4" />
            </Button>
          </div>
          {bookings?.map((b) => (
            <a key={b.code} href={`/booking/${b.code}`} className="group block">
              <Card className="flex items-center gap-4 p-4 transition group-hover:border-brand-400">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">{b.code}</span>
                    {statusBadge(b.status, t)}
                  </div>
                  <p className="text-sm font-medium text-slate-800">
                    {fmtDate(b.date, lang, { weekday: true })} → {fmtDate(b.returnDate, lang, { weekday: true })}
                  </p>
                  <p className="flex flex-wrap gap-x-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Plane className="h-3.5 w-3.5" /> {b.flight.code} {b.flight.scheduledArrival}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Ship className="h-3.5 w-3.5" /> {b.boat}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5" /> {b.quote.pax}
                    </span>
                  </p>
                </div>
                <ArrowRight className="h-5 w-5 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-brand-700" />
              </Card>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

/** Booking code box → /booking/<CODE>. Also used by admin for support. */
export function FindBookingBox({ t }: { t: T }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const clean = code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
  return (
    <Card className="p-4">
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (clean) router.push(`/booking/${clean}`);
        }}
      >
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t("รหัสการจอง เช่น ST-AB12CD", "Booking code, e.g. ST-AB12CD")}
            className="pl-9 font-mono uppercase"
            aria-label={t("รหัสการจอง", "Booking code")}
            autoCapitalize="characters"
          />
        </div>
        <Button type="submit" disabled={!clean}>
          {t("ค้นหา", "Find")}
        </Button>
      </form>
    </Card>
  );
}
