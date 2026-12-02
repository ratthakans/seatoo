"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, CheckCircle2, Copy, Link2, ShieldAlert, Ship, Waves, X } from "lucide-react";
import { fmtDate, thb } from "@seatoo/domain/format";
import { Advisory, LegStatus, Partner, Payout, SeaLevel, Trip, TripLeg, User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { QrScannerCard } from "@/components/backoffice/qr-scanner-card";
import { Badge, Button, Card, EmptyState, Tabs } from "@/components/shared/ui";

export function CaptainPortal({
  user,
  partner,
  initialJobs,
  initialPayouts,
  initialAdvisory,
}: {
  user: User | null;
  partner?: Partner;
  initialJobs: { trip: Trip; leg: TripLeg }[];
  initialPayouts: Payout[];
  initialAdvisory?: Advisory;
}) {
  const router = useRouter();
  const { lang, t, l } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  const [tab, setTab] = useState<"trips" | "scan" | "sea" | "earnings">("trips");
  const [jobs, setJobs] = useState(initialJobs);
  const [advisory, setAdvisory] = useState(initialAdvisory);
  const [busy, setBusy] = useState<string | null>(null);

  if (!user || (user.role !== "captain" && user.role !== "admin")) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("พอร์ทัลกัปตันเรือ", "Boat Captain Portal")}
        body={t(
          "เข้าสู่ระบบด้วยบัญชีกัปตันเรือ (087-331-5520 หรือ 089-462-8810) เพื่อรับงานเรือ สแกนตั๋ว และรายงานสภาพทะเล",
          "Sign in with a captain account to manage boat drops, charters and sea reports.",
        )}
        action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบกัปตัน", "Captain sign in")}</Button>}
      />
    );
  }

  async function setStatus(tripCode: string, legId: string, status: LegStatus) {
    setBusy(`${tripCode}-${legId}`);
    try {
      const res = await fetch("/api/partner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tripCode, legId, status, partnerId: partner?.id }),
      });
      if (!res.ok) return;
      const d = await res.json();
      setJobs((prev) => prev.map((j) => (j.trip.code === tripCode && j.leg.id === legId ? { trip: d.trip, leg: d.leg } : j)));
      toast("success", t("อัปเดตสถานะงานเรือแล้ว", "Boat trip updated"));
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  async function reportSea(level: SeaLevel) {
    setBusy(`sea-${level}`);
    try {
      const res = await fetch("/api/advisory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level }),
      });
      if (res.ok) {
        const d = await res.json();
        setAdvisory(d.advisory);
        toast("success", t("อัปเดตสภาพทะเลไปยัง E-Ticket ลูกค้าทุกคนแล้ว", "Sea report broadcast to all active E-Tickets"));
      }
    } finally {
      setBusy(null);
    }
  }

  const activeCount = jobs.filter((j) => j.leg.status !== "completed" && j.leg.status !== "declined").length;
  const pendingPayout = initialPayouts.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0);
  const totalEarned = initialPayouts.reduce((s, p) => s + p.amount, 0);
  const affiliateUrl = `/experiences/private-longtail-4-islands?ref=${partner?.id ?? "cap-mad"}`;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("คิวเรือที่รอดำเนินการ", "Upcoming boat jobs")}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular">{activeCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("สภาพทะเลที่ประกาศอยู่", "Active sea advisory")}</p>
          <p className="mt-1 text-base font-bold text-brand-800 capitalize">
            {advisory?.level ?? "calm"} · {advisory?.wave}
          </p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("ยอดรอโอนรายวัน", "Pending payout")}</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular">{thb(pendingPayout)}</p>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "trips", label: t("คิวเรือ & เหมาลำ", "Boat Schedule"), count: activeCount },
          { value: "scan", label: t("สแกนตั๋วหน้าหาด", "Scan Ticket") },
          { value: "sea", label: t("รายงานสภาพทะเล 07:30", "Sea Report") },
          { value: "earnings", label: t("รายได้ & ลิงก์ TikTok/IG", "Earnings & Link") },
        ]}
      />

      {tab === "trips" && (
        <div className="space-y-3">
          {jobs.map(({ trip, leg }) => {
            const key = `${trip.code}-${leg.id}`;
            return (
              <Card key={key} className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-brand-800">{trip.code}</span>
                    <span className="text-xs font-semibold text-slate-600 tabular">
                      {fmtDate(leg.date, lang)} · {leg.time}
                    </span>
                    <Badge tone={leg.type === "experience" ? "coral" : "brand"}>
                      {leg.type === "experience" ? t("ทริปเหมาลำ", "Charter") : t("รับ-ส่งหน้าหาด", "Beach drop")}
                    </Badge>
                    <Badge tone={leg.status === "completed" ? "success" : "neutral"}>{leg.status}</Badge>
                  </div>
                  <h3 className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
                    <Ship className="h-4 w-4 text-brand-700" />
                    {l(leg.title)}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {trip.contact.name} ({trip.travelers} {t("ท่าน", "pax")}) · {l(leg.location)}
                  </p>
                  <p className="text-xs font-semibold text-emerald-700 tabular">
                    {t("ค่าบริการ", "Payout")}: {thb(leg.payout)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {leg.status === "assigned" && (
                    <>
                      <Button size="sm" loading={busy === key} onClick={() => setStatus(trip.code, leg.id, "accepted")}>
                        <Check className="h-4 w-4" /> {t("รับงาน", "Accept")}
                      </Button>
                      <Button size="sm" variant="outline" loading={busy === key} onClick={() => setStatus(trip.code, leg.id, "declined")}>
                        <X className="h-4 w-4" /> {t("ปฏิเสธ", "Decline")}
                      </Button>
                    </>
                  )}
                  {leg.status === "accepted" && (
                    <Button size="sm" variant="accent" loading={busy === key} onClick={() => setStatus(trip.code, leg.id, "checked_in")}>
                      {t("รับผู้โดยสารขึ้นเรือ", "Guests aboard")}
                    </Button>
                  )}
                  {leg.status === "checked_in" && (
                    <Button size="sm" loading={busy === key} onClick={() => setStatus(trip.code, leg.id, "completed")}>
                      <CheckCircle2 className="h-4 w-4" /> {t("ส่งถึงหน้าหาด / จบทริป", "Complete trip")}
                    </Button>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "scan" && (
        <QrScannerCard
          partnerId={partner?.id}
          defaultCode={jobs.find((j) => j.leg.status !== "completed")?.trip.code ?? ""}
          title={t("สแกนตั๋วผู้โดยสารขึ้นเรือหางยาว", "Scan boat ticket")}
          subtitle={t("สแกนเพื่อยืนยันรับผู้โดยสารและสรุปยอดโอนรายวัน", "Scan to check guests aboard and log daily payout.")}
          onScanned={(trip, leg) => {
            setJobs((prev) => prev.map((j) => (j.trip.code === trip.code && j.leg.id === leg.id ? { trip, leg } : j)));
            router.refresh();
          }}
        />
      )}

      {tab === "sea" && (
        <div className="grid gap-4 md:grid-cols-3">
          {(
            [
              {
                level: "calm" as const,
                title: t("คลื่นสงบ (0.3–0.5 ม.)", "Calm seas"),
                desc: t("เปิดทุกจุดดำน้ำ ร่องน้ำจาบัง-เกาะหินงาม", "All reef sites open."),
              },
              {
                level: "moderate" as const,
                title: t("คลื่นปานกลาง (1.0–1.4 ม.)", "Moderate swell"),
                desc: t("สลับจุดดำน้ำไปฝั่งหลบลมอัตโนมัติ", "Shift snorkeling to sheltered bays."),
              },
              {
                level: "suspended" as const,
                title: t("งดออกเรือ (2.0+ ม.)", "Suspended"),
                desc: t("แจ้งเลื่อนรอบและคุ้มครองลูกค้าอัตโนมัติ", "Suspend sailings & auto-rebook."),
              },
            ] as const
          ).map((opt) => {
            const active = advisory?.level === opt.level;
            return (
              <Card key={opt.level} className={`p-5 space-y-3 ${active ? "border-brand-700 ring-1 ring-brand-700" : ""}`}>
                <div className="flex items-center justify-between">
                  <Waves className="h-5 w-5 text-brand-700" />
                  {active && <Badge tone="brand">{t("กำลังประกาศ", "Active")}</Badge>}
                </div>
                <h3 className="text-base font-semibold text-slate-900">{opt.title}</h3>
                <p className="text-xs text-slate-500">{opt.desc}</p>
                <Button
                  size="sm"
                  block
                  variant={active ? "secondary" : "primary"}
                  loading={busy === `sea-${opt.level}`}
                  onClick={() => reportSea(opt.level)}
                >
                  {t("อัปเดตสภาพทะเล", "Broadcast status")}
                </Button>
              </Card>
            );
          })}
        </div>
      )}

      {tab === "earnings" && (
        <div className="space-y-5">
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-base font-semibold text-slate-900">
              <Link2 className="h-4 w-4 text-brand-700" />
              {t("ลิงก์รับจองส่วนตัวสำหรับแปะ TikTok / IG (รับส่วนแบ่ง +10%)", "Personal TikTok / IG booking link (+10% referral)")}
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-slate-50 p-3 font-mono text-xs text-slate-700">
              <span className="truncate flex-1">seatoo.co{affiliateUrl}</span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}${affiliateUrl}`);
                  toast("success", t("คัดลอกลิงก์ส่วนตัวแล้ว", "Affiliate link copied"));
                }}
              >
                <Copy className="h-3.5 w-3.5" />
              </Button>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">{t("ประวัติโอนเงินกัปตัน", "Captain payouts")}</h2>
                <p className="text-xs text-slate-500">{partner?.bankAccount}</p>
              </div>
              <p className="text-lg font-bold text-slate-900 tabular">{thb(totalEarned)}</p>
            </div>
            <div className="divide-y divide-slate-100">
              {initialPayouts.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-5 py-3.5 text-sm">
                  <div>
                    <p className="font-mono font-semibold text-slate-900">{p.tripCode}</p>
                    <p className="text-xs text-slate-500">{fmtDate(p.createdAt, lang)}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold tabular">{thb(p.amount)}</span>
                    <Badge tone={p.status === "paid" ? "success" : "warning"}>
                      {p.status === "paid" ? t("โอนแล้ว", "Paid") : t("รอโอน", "Pending")}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  );
}
