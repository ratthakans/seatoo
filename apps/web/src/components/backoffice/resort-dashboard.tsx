"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  CalendarDays,
  Copy,
  ExternalLink,
  Link2,
  Plane,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Ship,
  Users,
  Wallet,
} from "lucide-react";
import { fmtDate, thb } from "@seatoo/domain/format";
import type { GuaranteeStatus } from "@seatoo/domain/guarantee";
import type { User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, EmptyState, cn } from "@/components/shared/ui";
import { bangkokToday } from "@/components/backoffice/guarantee-cases";
import { bookingLabel, guaranteeLabel } from "@/components/backoffice/status";
import { LoadErrorCard } from "@/components/backoffice/views/load-error";
import { kpiText } from "@/components/backoffice/views/load-state";
import { StatusBadge } from "@/components/backoffice/status-badge";

/** Row shape of GET /api/v1/resort/arrivals (see docs/pm/CONTRACTS.md). */
interface Arrival {
  code: string;
  status: "pending_payment" | "confirmed" | "completed" | "cancelled";
  guest: string;
  pax: number;
  date: string;
  flight: { code: string; scheduledArrival: string };
  boat: string;
  boatDate: string;
  returnDate: string;
  guarantee: GuaranteeStatus | null;
  commission: number;
}

const PUBLIC_ORIGIN = "https://seatoo.co";

export function ResortDashboard({
  user,
  resortSlug,
  resortName,
}: {
  user: User | null;
  /** Resort to show: the user's own `resortSlug`, or the `?resort=` chosen by an admin. */
  resortSlug: string | null;
  resortName: string;
}) {
  const { lang, t } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  const [arrivals, setArrivals] = useState<Arrival[] | null>(null);
  const [commissionTotal, setCommissionTotal] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const allowed = Boolean(user && (user.role === "resort" || user.role === "admin"));

  const load = useCallback(async () => {
    if (!allowed || !resortSlug) return;
    setLoading(true);
    try {
      const qs = user?.role === "admin" ? `?resort=${encodeURIComponent(resortSlug)}` : "";
      const res = await fetch(`/api/v1/resort/arrivals${qs}`, { cache: "no-store" });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(d.error ?? "server_error");
        return;
      }
      setError(null);
      setArrivals(d.arrivals ?? []);
      // R-12: the commission comes from the server; a missing number is shown as unknown, not ฿0.
      setCommissionTotal(typeof d.commissionTotal === "number" ? d.commissionTotal : null);
    } catch {
      setError("offline");
    } finally {
      setLoading(false);
    }
  }, [allowed, resortSlug, user?.role]);

  useEffect(() => {
    load();
  }, [load]);

  const today = bangkokToday();
  const pendingCount = useMemo(() => (arrivals ?? []).filter((a) => a.status === "pending_payment").length, [arrivals]);
  const groups = useMemo(() => {
    const map = new Map<string, Arrival[]>();
    for (const a of arrivals ?? []) {
      if (a.status === "cancelled" || a.status === "pending_payment") continue;
      const key = a.boatDate || a.date;
      map.set(key, [...(map.get(key) ?? []), a]);
    }
    return Array.from(map.entries())
      .sort((x, y) => x[0].localeCompare(y[0]))
      .map(([date, rows]) => ({ date, rows: rows.sort((p, q) => p.boat.localeCompare(q.boat)) }));
  }, [arrivals]);

  if (!allowed) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("สำหรับรีสอร์ตพาร์ทเนอร์", "Resort partner dashboard")}
        body={t(
          "เข้าสู่ระบบด้วยบัญชีรีสอร์ตเพื่อดูแขกที่จะมาถึงและค่าคอมมิชชัน",
          "Sign in with your resort account to see arriving guests and your commission.",
        )}
        action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบรีสอร์ต", "Resort sign in")}</Button>}
      />
    );
  }

  if (!resortSlug) {
    return (
      <EmptyState
        icon={<Link2 className="h-6 w-6" />}
        title={t("บัญชียังไม่ได้ผูกกับรีสอร์ต", "Account not linked to a resort")}
        body={t("ติดต่อทีม SEATOO เพื่อผูกบัญชีนี้กับรีสอร์ตของคุณ", "Contact the SEATOO team to link this account to your resort.")}
      />
    );
  }

  const resortLink = `${PUBLIC_ORIGIN}/r/${resortSlug}`;
  const unavailable = t("ไม่ทราบ (โหลดไม่สำเร็จ)", "Unavailable (load failed)");
  const upcoming = (arrivals ?? []).filter(
    (a) => (a.status === "confirmed" || a.status === "completed") && (a.boatDate || a.date) >= today,
  );
  const upcomingPax = upcoming.reduce((s, a) => s + a.pax, 0);
  const openIssues = upcoming.filter((a) => a.guarantee && a.guarantee !== "resolved" && a.guarantee !== "on_track").length;

  function copy(text: string, msg: string) {
    navigator.clipboard?.writeText(text).then(
      () => toast("success", msg),
      () => toast("error", t("คัดลอกไม่สำเร็จ", "Copy failed")),
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="rounded-2xl bg-brand-800 p-5 text-white">
        <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-200">
          <Building2 className="h-3.5 w-3.5" /> {t("แดชบอร์ดรีสอร์ต", "Resort dashboard")}
        </p>
        <h1 className="mt-1 text-2xl font-bold">{resortName}</h1>
        <p className="mt-0.5 text-sm text-brand-100">
          {t("แขก SEATOO: สนามบินหาดใหญ่ → ปากบารา → หลีเป๊ะ", "SEATOO guests: Hat Yai airport → Pak Bara → Koh Lipe")}
        </p>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Kpi
          icon={<Users className="h-4 w-4" />}
          label={t("แขกที่จะมาถึง", "Upcoming guests")}
          value={kpiText(arrivals, error, () => `${upcomingPax}`)}
          sub={
            error
              ? unavailable
              : !arrivals
                ? undefined
                : pendingCount > 0
                  ? t(`${upcoming.length} ยืนยัน · ${pendingCount} รอชำระ`, `${upcoming.length} confirmed · ${pendingCount} unpaid`)
                  : t(`${upcoming.length} การจอง`, `${upcoming.length} bookings`)
          }
        />
        <Kpi
          icon={<Wallet className="h-4 w-4" />}
          label={t("ค่าคอมมิชชัน", "Commission earned")}
          value={kpiText(arrivals, error, () => (commissionTotal === null ? "—" : thb(commissionTotal)))}
          sub={error ? unavailable : t("10% ของยอดที่ชำระแล้ว", "10% of paid bookings")}
          valueClass="text-emerald-700"
        />
        <Kpi
          icon={<ShieldCheck className="h-4 w-4" />}
          label={t("เคสการันตี", "Guarantee cases")}
          value={kpiText(arrivals, error, () => `${openIssues}`)}
          sub={
            error
              ? unavailable
              : !arrivals
                ? undefined
                : openIssues
                  ? t("SEATOO กำลังดูแล", "SEATOO is handling")
                  : t("ทุกอย่างปกติ", "All on track")
          }
          valueClass={!error && openIssues ? "text-amber-700" : undefined}
        />
      </div>

      {/* Arrivals */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Ship className="h-4 w-4 text-brand-700" />
            {t("แขกที่จะมาถึง (Arrival Sync)", "Arriving guests (Arrival Sync)")}
          </h2>
          <Button size="sm" variant="ghost" loading={loading} onClick={load}>
            <RefreshCw className="h-4 w-4" />
            {t("รีเฟรช", "Refresh")}
          </Button>
        </div>

        {error ? (
          <div className="p-4">
            <LoadErrorCard error={error} onRetry={() => void load()} what={t("โหลดรายชื่อแขกไม่สำเร็จ", "Could not load arrivals")} />
          </div>
        ) : arrivals === null ? (
          <p className="p-5 text-sm text-slate-500">{t("กำลังโหลด…", "Loading…")}</p>
        ) : groups.length === 0 ? (
          <p className="p-5 text-sm text-slate-500">
            {t("ยังไม่มีแขกที่จองผ่านลิงก์รีสอร์ต — ส่งลิงก์ด้านล่างให้แขกได้เลย", "No guests booked through your link yet — share the link below.")}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {groups.map((g) => {
              const isToday = g.date === today;
              const past = g.date < today;
              return (
                <section key={g.date} className={cn(isToday && "bg-amber-50/70", past && "opacity-60")}>
                  <div className="flex items-center gap-2 px-4 pb-1 pt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {fmtDate(g.date, lang, { weekday: true })}
                    {isToday && <Badge tone="coral">{t("วันนี้", "Today")}</Badge>}
                    <span className="ml-auto normal-case tracking-normal">
                      {g.rows.reduce((s, r) => s + r.pax, 0)} {t("ท่าน", "pax")}
                    </span>
                  </div>
                  {g.rows.map((a) => (
                    <div key={a.code} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-base font-semibold text-slate-900">
                          {a.guest}{" "}
                          <span className="text-sm font-normal text-slate-500">
                            · {a.pax} {t("ท่าน", "pax")}
                          </span>
                        </p>
                        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Plane className="h-3.5 w-3.5" />
                            {a.flight.code} {a.flight.scheduledArrival}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Ship className="h-3.5 w-3.5" />
                            {t("เรือ", "Boat")} {a.boat}
                            {a.boatDate !== a.date && ` · ${fmtDate(a.boatDate, lang)}`}
                          </span>
                          <span className="font-mono text-xs text-slate-400">{a.code}</span>
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        {a.status === "pending_payment" && (
                          <StatusBadge kind="booking" status={a.status}>
                            {bookingLabel(a.status, lang)}
                          </StatusBadge>
                        )}
                        {a.guarantee && (
                          <StatusBadge kind="guarantee" status={a.guarantee}>
                            {guaranteeLabel(a.guarantee, lang)}
                          </StatusBadge>
                        )}
                        {a.commission > 0 && <span className="text-sm font-semibold text-emerald-700 tabular">+{thb(a.commission)}</span>}
                      </div>
                    </div>
                  ))}
                </section>
              );
            })}
          </div>
        )}
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {/* Resort link */}
        <Card className="space-y-3 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Link2 className="h-4 w-4 text-brand-700" />
            {t("ลิงก์จองของรีสอร์ต", "Your resort booking link")}
          </h3>
          <p className="text-sm text-slate-600">
            {t(
              "ส่งลิงก์นี้ในอีเมลยืนยันการจองหรือแชตกับแขก ทุกการจองที่ชำระแล้วผ่านลิงก์นี้ได้ค่าคอม 10%",
              "Put this link in your confirmation email or guest chat. Every paid booking through it earns you 10%.",
            )}
          </p>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <span className="min-w-0 flex-1 truncate font-mono text-sm text-slate-800">{resortLink}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="md" onClick={() => copy(resortLink, t("คัดลอกลิงก์แล้ว", "Link copied"))}>
              <Copy className="h-4 w-4" />
              {t("คัดลอกลิงก์", "Copy link")}
            </Button>
            <Button size="md" variant="outline" href={`/r/${resortSlug}`}>
              <ExternalLink className="h-4 w-4" />
              {t("ดูหน้าที่แขกเห็น", "Preview")}
            </Button>
          </div>
        </Card>

        {/* Booking.com allowlist */}
        <Card className="space-y-3 p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <ShieldCheck className="h-4 w-4 text-brand-700" />
            {t("เพิ่ม seatoo.co ใน Booking.com allowlist", "Add seatoo.co to your Booking.com allowlist")}
          </h3>
          <p className="text-sm text-slate-600">
            {t(
              "Booking.com จะบล็อกลิงก์ในข้อความถึงแขก ถ้าโดเมนไม่อยู่ใน allowlist — ทำครั้งเดียว ใช้เวลา 1 นาที",
              "Booking.com blocks links in guest messages unless the domain is allowlisted — one-time, about a minute.",
            )}
          </p>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
            <li>{t("เข้า Booking.com Extranet", "Sign in to the Booking.com Extranet")}</li>
            <li>{t("ไปที่ Inbox → Messaging preferences / การตั้งค่าข้อความ", "Go to Inbox → Messaging preferences")}</li>
            <li>{t("หา “Allowed links / Allowlisted domains”", "Find “Allowed links / Allowlisted domains”")}</li>
            <li>
              {t("เพิ่มโดเมน", "Add the domain")} <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono">seatoo.co</code>{" "}
              {t("แล้วกดบันทึก", "and save")}
            </li>
          </ol>
          <Button size="md" variant="outline" onClick={() => copy("seatoo.co", t("คัดลอก seatoo.co แล้ว", "seatoo.co copied"))}>
            <Copy className="h-4 w-4" />
            {t("คัดลอก seatoo.co", "Copy seatoo.co")}
          </Button>
        </Card>
      </div>

      {/* v8.0 Agoda / Direct WhatsApp Concierge Kit */}
      <Card className="space-y-3 p-4">
        <h3 className="text-sm font-semibold text-slate-900">
          {t("ชุดข้อความสำหรับแขก Agoda & Direct Booking (ไม่ติดลบลิงก์)", "Agoda & Direct Guest Template (OTA-Safe)")}
        </h3>
        <p className="text-sm text-slate-600">
          {t(
            "สำหรับแขกที่จองผ่าน Agoda (หรือแชตที่บล็อกลิงก์) ส่งข้อความนี้เพื่อให้แขกทัก WhatsApp SEATOO Concierge โดยตรงและยังนับยอดเข้าชื่อรีสอร์ตของคุณ",
            "For Agoda guests or channels that strip URLs, send this copy so guests message SEATOO WhatsApp Concierge directly while still credited to your resort.",
          )}
        </p>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
          {`Flying into Hat Yai (HDY) for ${resortName}? Book our official Seamless Airport-to-Beach Concierge (van + speedboat + cashless longtail + flight-delay guarantee) at seatoo.co/r/${resortSlug} — or search "SEATOO Koh Lipe" on WhatsApp and mention "${resortName}".`}
        </div>
        <Button
          size="md"
          variant="outline"
          onClick={() =>
            copy(
              `Flying into Hat Yai (HDY) for ${resortName}? Book our official Seamless Airport-to-Beach Concierge (van + speedboat + cashless longtail + flight-delay guarantee) at ${resortLink} — or message SEATOO Concierge on WhatsApp and mention "${resortName}".`,
              t("คัดลอกข้อความแล้ว", "Template copied"),
            )
          }
        >
          <Copy className="h-4 w-4" />
          {t("คัดลอกข้อความสำหรับแขก", "Copy guest template")}
        </Button>
      </Card>
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  sub,
  valueClass,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  valueClass?: string;
}) {
  return (
    <Card className="min-w-0 p-3 sm:p-4">
      <p className="flex items-center gap-1.5 text-[11px] text-slate-500 sm:text-xs">
        {icon}
        {label}
      </p>
      <p className={cn("mt-1 text-lg font-bold break-words text-slate-900 tabular sm:text-2xl", valueClass)}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-slate-400">{sub}</p>}
    </Card>
  );
}
