"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Bus, Check, CheckCircle2, Phone, Plane, ShieldAlert, X } from "lucide-react";
import { fmtDate, thb } from "@seatoo/domain/format";
import { LegStatus, Partner, Payout, Trip, TripLeg, User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { QrScannerCard } from "@/components/backoffice/qr-scanner-card";
import { Badge, Button, Card, EmptyState, Tabs } from "@/components/shared/ui";

export function DriverPortal({
  user,
  partner,
  initialJobs,
  initialPayouts,
}: {
  user: User | null;
  partner?: Partner;
  initialJobs: { trip: Trip; leg: TripLeg }[];
  initialPayouts: Payout[];
}) {
  const router = useRouter();
  const { lang, t, l } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  const [tab, setTab] = useState<"queue" | "scan" | "earnings">("queue");
  const [jobs, setJobs] = useState(initialJobs);
  const [busy, setBusy] = useState<string | null>(null);

  if (!user || (user.role !== "driver" && user.role !== "admin")) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("พอร์ทัลคนขับรถรับส่ง", "Transfer Driver Portal")}
        body={t(
          "เข้าสู่ระบบด้วยบัญชีคนขับรถรับส่ง (081-990-2145) เพื่อดูคิวรับสนามบินหาดใหญ่และค่าเที่ยว",
          "Sign in with a driver account to view Hat Yai Airport pickups and trip payouts.",
        )}
        action={<Button onClick={() => openAuth("/dashboard")}>{t("เข้าสู่ระบบคนขับ", "Driver sign in")}</Button>}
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
      toast("success", t("อัปเดตสถานะรับ-ส่งแล้ว", "Pickup status updated"));
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  const activeCount = jobs.filter((j) => j.leg.status !== "completed" && j.leg.status !== "declined").length;
  const delayedCount = jobs.filter((j) => j.trip.delayReported && j.leg.status !== "completed").length;
  const pendingPayout = initialPayouts.filter((p) => p.status === "pending").reduce((s, p) => s + p.amount, 0);
  const totalEarned = initialPayouts.reduce((s, p) => s + p.amount, 0);

  return (
    <div className="space-y-6">
      {/* Driver KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("คิวรับ-ส่งที่รอดำเนินการ", "Active pickups")}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular">{activeCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("ไฟล์ทแจ้งดีเลย์", "Flight delay alerts")}</p>
          <p className={`mt-1 text-2xl font-bold tabular ${delayedCount > 0 ? "text-amber-600" : "text-slate-900"}`}>{delayedCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("ค่าเที่ยวรอโอน", "Pending payout")}</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular">{thb(pendingPayout)}</p>
        </Card>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "queue", label: t("คิวรับสนามบิน HDY", "HDY Pickup Queue"), count: activeCount },
          { value: "scan", label: t("สแกนตั๋วขึ้นรถ", "Scan Passenger QR") },
          { value: "earnings", label: t("ค่าเที่ยว & โอนเงิน", "Trip Earnings") },
        ]}
      />

      {tab === "queue" && (
        <div className="space-y-4">
          {/* Hong Move EV Backhaul Optimizer (Prevents empty return trips & missed return flights) */}
          <Card className="border-emerald-200 bg-emerald-50/60 p-4 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div className="space-y-0.5 text-xs text-emerald-950">
              <p className="font-bold">
                ⚡ {t("จับคู่รับแขกขากลับอัตโนมัติ (Backhaul: ปากบารา → สนามบิน HDY)", "Backhaul Matcher: Pak Bara → HDY Airport")}
              </p>
              <p className="text-emerald-900/80">
                {t(
                  "ส่งแขกรอบเรือ 11:30 น. ถึงปากบารา 10:15 น. → รอรับแขกเรือขากลับรอบ 11:00 น. กลับสนามบินหาดใหญ่ได้ทันที (ประหยัดรถวิ่งเปล่า 100% + แขกทันไฟล์ท 15:10 น.)",
                  "Drop off 11:30 boat guests at 10:15 → pick up 11:00 returning island guests straight back to HDY Airport (zero empty miles).",
                )}
              </p>
            </div>
            <Badge tone="success" dot>
              {t("แบต EV พร้อมวิ่งไป-กลับ 250 กม.", "EV Range Ready · 250km")}
            </Badge>
          </Card>

          <div className="space-y-3">
            {jobs.map(({ trip, leg }) => {
              const key = `${trip.code}-${leg.id}`;
              return (
                <Card key={key} className={`p-5 ${trip.delayReported ? "border-amber-300 bg-amber-50/30" : ""}`}>
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-brand-800">{trip.code}</span>
                        <span className="text-xs font-semibold text-slate-700 tabular">
                          {fmtDate(leg.date, lang)} · {leg.time}
                        </span>
                        {trip.flight && (
                          <Badge tone="brand">
                            <Plane className="h-3 w-3" /> {trip.flight.code} ({trip.flight.time})
                          </Badge>
                        )}
                        {trip.delayReported && (
                          <Badge tone="warning">
                            <AlertTriangle className="h-3 w-3" /> {t("ไฟล์ทดีเลย์", "Delayed")}
                          </Badge>
                        )}
                        <Badge tone={leg.status === "completed" ? "success" : leg.status === "checked_in" ? "warning" : "neutral"}>
                          {leg.status}
                        </Badge>
                      </div>
                      <h3 className="flex items-center gap-1.5 text-base font-semibold text-slate-900">
                        <Bus className="h-4 w-4 text-brand-700" />
                        {trip.contact.name} ({trip.travelers} {t("ท่าน", "pax")})
                      </h3>
                      <p className="text-xs text-slate-500">
                        {l(leg.location)} → {t("ท่าเรือปากบารา", "Pak Bara Pier")}{" "}
                        <span className="font-semibold text-brand-800">
                          ({t("ต้องถึงท่าก่อนเรือออก", "Boat cutoff")} {trip.schedule?.boatDepart ?? "-"})
                        </span>
                      </p>
                      <div className="flex items-center gap-3 text-xs">
                        <a
                          href={`tel:${trip.contact.phone}`}
                          className="inline-flex items-center gap-1 font-medium text-brand-700 hover:underline"
                        >
                          <Phone className="h-3 w-3" /> {trip.contact.phone}
                        </a>
                        <span className="font-semibold text-emerald-700 tabular">
                          {t("ค่าเที่ยว", "Payout")}: {thb(leg.payout)}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {leg.status === "assigned" && (
                        <>
                          <Button size="sm" loading={busy === key} onClick={() => setStatus(trip.code, leg.id, "accepted")}>
                            <Check className="h-4 w-4" /> {t("รับงาน", "Accept")}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            loading={busy === key}
                            onClick={() => setStatus(trip.code, leg.id, "declined")}
                          >
                            <X className="h-4 w-4" /> {t("ปฏิเสธ", "Decline")}
                          </Button>
                        </>
                      )}
                      {leg.status === "accepted" && (
                        <Button
                          size="sm"
                          variant="accent"
                          loading={busy === key}
                          onClick={() => setStatus(trip.code, leg.id, "checked_in")}
                        >
                          {t("รับผู้โดยสารขึ้นรถแล้ว", "Passenger aboard")}
                        </Button>
                      )}
                      {leg.status === "checked_in" && (
                        <Button size="sm" loading={busy === key} onClick={() => setStatus(trip.code, leg.id, "completed")}>
                          <CheckCircle2 className="h-4 w-4" /> {t("ส่งถึงท่าเรือปากบาราแล้ว", "Arrived at Pak Bara")}
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      )}

      {tab === "scan" && (
        <QrScannerCard
          partnerId={partner?.id}
          defaultCode={jobs.find((j) => j.leg.status !== "completed")?.trip.code ?? ""}
          title={t("สแกน QR ผู้โดยสารที่สนามบิน / ท่าเรือ", "Scan traveler QR at pickup / pier")}
          subtitle={t(
            "สแกนครั้งที่ 1 เมื่อรับผู้โดยสารขึ้นรถ และครั้งที่ 2 เมื่อส่งถึงท่าเรือปากบารา",
            "Scan once on pickup, and again on arrival at Pak Bara pier.",
          )}
          onScanned={(trip, leg) => {
            setJobs((prev) => prev.map((j) => (j.trip.code === trip.code && j.leg.id === leg.id ? { trip, leg } : j)));
            router.refresh();
          }}
        />
      )}

      {tab === "earnings" && (
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">{t("สรุปค่าเที่ยวรถตู้", "Transfer payouts")}</h2>
              <p className="text-xs text-slate-500">
                {partner?.vehicle} · {partner?.bankAccount}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-500">{t("สะสมทั้งหมด", "Total earned")}</p>
              <p className="text-lg font-bold text-slate-900 tabular">{thb(totalEarned)}</p>
            </div>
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
      )}
    </div>
  );
}
