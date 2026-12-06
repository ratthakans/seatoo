"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, LayoutDashboard, LogOut, Plane, Search, Ship, Ticket, Users } from "lucide-react";
import { errorText, label } from "@seatoo/design-tokens";
import type { PublicBooking } from "@seatoo/domain/concierge";
import { fmtDate, thb } from "@seatoo/domain/format";
import type { MarketplaceOrder } from "@seatoo/domain/orders";
import type { User } from "@seatoo/domain/types";
import { useT, useToast } from "@/components/shared/providers";
import { Button, Card, EmptyState, Input, Skeleton, Tabs } from "@/components/shared/ui";
import { BookingStatusPill } from "@/components/booking/status-pill";
import { canChooseReturnBoat } from "@/components/booking/return-boat";
import { IslandGuide } from "@/components/booking/island-guide";
import { bangkokToday, groupTrips, guideTrip, normaliseCode } from "./trips";

type Me = { user: User; bookings: PublicBooking[] };

/** Guest "My trips" on /account: GET /api/v1/me → upcoming / past, find by code, sign out. */
export function AccountTrips() {
  const { t, lang } = useT();
  const toast = useToast();
  const router = useRouter();
  const [me, setMe] = useState<Me | null>(null);
  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"upcoming" | "past">("upcoming");
  const [code, setCode] = useState("");
  const [signingOut, setSigningOut] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const r = await fetch("/api/v1/me", { cache: "no-store" });
      if (r.status === 401) {
        router.replace("/login?next=%2Faccount");
        return;
      }
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setError(d.error ?? "server_error");
        return;
      }
      setMe(d as Me);
      try {
        const or = await fetch("/api/v1/orders", { cache: "no-store" });
        if (or.ok) {
          const od = await or.json().catch(() => ({}));
          if (Array.isArray(od?.orders)) setOrders(od.orders as MarketplaceOrder[]);
        }
      } catch {
        /* ignore optional orders fetch */
      }
    } catch {
      setError("network");
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const groups = useMemo(() => groupTrips(me?.bookings ?? [], bangkokToday()), [me]);

  function findByCode(e: React.FormEvent) {
    e.preventDefault();
    const c = normaliseCode(code);
    if (!c) return;
    if (c.startsWith("SO-")) router.push(`/order/${c}`);
    else router.push(`/booking/${c}`);
  }

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/v1/auth/logout", { method: "POST" });
    } finally {
      toast("info", t("ออกจากระบบแล้ว", "Signed out"));
      router.replace("/");
      router.refresh();
    }
  }

  if (error && !me) {
    return (
      <Card className="space-y-3 p-6 text-center">
        <p className="text-sm text-slate-700">{errorText(error, lang)}</p>
        <Button variant="outline" onClick={load}>
          {label("action.retry", lang)}
        </Button>
      </Card>
    );
  }
  if (!me) {
    return (
      <div className="space-y-6" aria-busy="true" aria-label={t("กำลังโหลดทริปของคุณ", "Loading your trips")}>
        <div className="space-y-2">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-48" />
          <Skeleton className="h-4 w-56" />
        </div>
        <Skeleton className="h-11 w-full" />
        <div className="space-y-3">
          <Card className="space-y-3 p-5">
            <Skeleton className="h-5 w-44" />
            <Skeleton className="h-4 w-2/3" />
          </Card>
          <Card className="space-y-3 p-5">
            <Skeleton className="h-5 w-36" />
            <Skeleton className="h-4 w-1/2" />
          </Card>
        </div>
      </div>
    );
  }

  const { user } = me;
  const list = tab === "upcoming" ? groups.upcoming : groups.past;
  const partner = user.role !== "traveler";
  const guideFor = guideTrip(groups.upcoming);

  return (
    <div className="space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">{t("บัญชีของฉัน", "My account")}</p>
          <h1 className="mt-1 text-3xl font-bold tracking-[-0.02em] text-[var(--st-ink)]">{t("ทริปของฉัน", "My trips")}</h1>
          <p className="mt-1 text-sm text-[var(--st-muted)]">
            {user.name} · {user.phone}
            {partner && ` · ${label(`role.${user.role}`, lang)}`}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={signOut} loading={signingOut}>
          <LogOut className="h-4 w-4" /> {label("action.sign_out", lang)}
        </Button>
      </header>

      {partner && (
        <Card className="flex flex-col gap-3 border-[var(--st-sea)]/30 bg-[var(--st-sea-light)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-[var(--st-navy)]">
            {t("บัญชีนี้เป็นบัญชีพาร์ทเนอร์ งานของคุณอยู่ใน Backoffice", "This is a partner account — your work is in the Backoffice.")}
          </p>
          <Button size="sm" href="/dashboard">
            <LayoutDashboard className="h-4 w-4" /> {t("ไปที่ Backoffice", "Open the Backoffice")}
          </Button>
        </Card>
      )}

      <form onSubmit={findByCode} className="flex gap-2" role="search">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder={t("หาการจองด้วยรหัส เช่น ST-XXXX หรือ SO-XXXX", "Find a trip by code, e.g. ST-XXXX or SO-XXXX")}
          aria-label={t("รหัสการจอง", "Booking code")}
          className="uppercase"
          maxLength={24}
        />
        <Button type="submit" variant="outline" aria-label={t("ค้นหา", "Find")}>
          <Search className="h-4 w-4" />
        </Button>
      </form>

      {orders.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold uppercase tracking-[0.12em] text-brand-800">
              {t(`SEATOO Trip Wallets (${orders.length})`, `SEATOO Trip Wallets (${orders.length})`)}
            </h2>
            <Link href="/explore" className="text-xs font-bold text-brand-700 hover:underline">
              {t("จองแพ็กเกจเพิ่ม", "Explore more")}
            </Link>
          </div>
          <ul className="space-y-2.5">
            {orders.map((o) => (
              <li key={o.code}>
                <Link
                  href={`/order/${encodeURIComponent(o.code)}`}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-white p-4 shadow-xs transition hover:border-brand-400 hover:shadow-card"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-brand-900 px-2 py-0.5 font-mono text-xs font-extrabold text-white">{o.code}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                          o.status === "confirmed" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {o.status === "confirmed" ? t("ยืนยันแล้ว · QR พร้อมใช้", "Confirmed · QR Ready") : t("รอชำระเงิน", "Pending")}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-bold text-brand-900">
                      {t(`${o.items.length} รายการในทริป`, `${o.items.length} items in Trip Wallet`)} · {thb(o.pricing.totalThb)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-brand-700" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "upcoming", label: t("กำลังจะเดินทาง", "Upcoming"), count: groups.upcoming.length },
          { value: "past", label: t("ที่ผ่านมา", "Past"), count: groups.past.length },
        ]}
      />

      {list.length === 0 ? (
        <EmptyState
          icon={<Ticket className="h-6 w-6" />}
          title={tab === "upcoming" ? t("ยังไม่มีทริปที่กำลังจะเดินทาง", "No upcoming trips yet") : t("ยังไม่มีทริปที่ผ่านมา", "No past trips")}
          body={
            tab === "upcoming"
              ? t(
                  "จองผ่านลิงก์จากรีสอร์ตของคุณ หรือเช็กเที่ยวบินก่อนว่าทันเรือรอบที่เรารับประกัน",
                  "Book through your resort's link, or check your flight first to see which guaranteed boat it makes.",
                )
              : undefined
          }
          action={
            tab === "upcoming" ? (
              <Button href="/planner">
                {t("เช็กเที่ยวบินของฉัน", "Check my flight")} <ArrowRight className="h-4 w-4" />
              </Button>
            ) : undefined
          }
        />
      ) : (
        <ul className="space-y-3">
          {list.map((b) => (
            <li key={b.code}>
              <TripCard booking={b} />
            </li>
          ))}
        </ul>
      )}

      {/* V-5: with a paid upcoming trip, show "what to do on Koh Lipe" (partner WhatsApp carries its code). */}
      {tab === "upcoming" && guideFor && <IslandGuide code={guideFor.code} />}
    </div>
  );
}

function TripCard({ booking: b }: { booking: PublicBooking }) {
  const { t, lang } = useT();
  return (
    <Link
      href={`/booking/${encodeURIComponent(b.code)}`}
      className="block rounded-2xl border border-[var(--st-hairline)] bg-white p-4 transition hover:border-brand-300 hover:shadow-sm sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-mono text-lg font-bold tracking-wide text-[var(--st-ink)]">{b.code}</p>
          <p className="mt-0.5 text-sm text-[var(--st-muted)]">
            {fmtDate(b.date, lang, { weekday: true })} → {fmtDate(b.returnDate, lang, { weekday: true })}
          </p>
        </div>
        <BookingStatusPill booking={b} />
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-700">
        <span className="inline-flex items-center gap-1">
          <Plane className="h-4 w-4 text-brand-700" /> {b.flight.code} · {b.flight.scheduledArrival}
        </span>
        <span className="inline-flex items-center gap-1">
          <Ship className="h-4 w-4 text-brand-700" /> {t("เรือ", "Boat")} {b.boat}
        </span>
        {b.returnBoat && (
          <span className="inline-flex items-center gap-1" data-testid="trip-return-boat">
            <Ship className="h-4 w-4 -scale-x-100 text-brand-700" /> {t("ขากลับ", "Back")} {b.returnBoat}
          </span>
        )}
        <span className="inline-flex items-center gap-1">
          <Users className="h-4 w-4 text-brand-700" /> {b.passengers.length}
        </span>
        <span className="ml-auto font-semibold tabular text-[var(--st-ink)]">{thb(b.quote.total)}</span>
      </div>
      {b.status === "pending_payment" && (
        <p className="mt-3 text-xs font-medium text-[var(--st-warn)]">
          {t("ชำระเงินเพื่อยืนยันที่นั่ง แตะเพื่อชำระ", "Pay to keep your seats — tap to pay")}
        </p>
      )}
      {b.status !== "pending_payment" && !b.returnBoat && canChooseReturnBoat(b, bangkokToday()) && (
        <p className="mt-3 text-xs font-medium text-brand-800" data-testid="trip-pick-return-boat">
          {t("ยังไม่ได้เลือกเรือขากลับ แตะเพื่อเลือก", "No boat home chosen yet — tap to pick one")}
        </p>
      )}
    </Link>
  );
}
