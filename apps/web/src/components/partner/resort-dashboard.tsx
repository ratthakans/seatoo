"use client";

import Link from "next/link";
import { Building2, Copy, ExternalLink, ShieldAlert, Ship, Shirt } from "lucide-react";
import { TRY_ON } from "@seatoo/domain/catalog";
import { fmtDate, thb } from "@seatoo/domain/format";
import { Stay, Trip, User } from "@seatoo/domain/types";
import { useAuthModal, useT, useToast } from "@/components/shared/providers";
import { Badge, Button, Card, EmptyState } from "@/components/shared/ui";

export function ResortDashboard({
  user,
  stay,
  arrivals,
}: {
  user: User | null;
  stay: Stay;
  arrivals: Trip[];
}) {
  const { lang, t, l } = useT();
  const { openAuth } = useAuthModal();
  const toast = useToast();

  if (!user || (user.role !== "resort" && user.role !== "admin")) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" />}
        title={t("สำหรับรีสอร์ทพาร์ทเนอร์", "Resort Partner Dashboard")}
        body={t("เข้าสู่ระบบด้วยบัญชีรีสอร์ทเพื่อดูตารางเรือแขกที่กำลังจะมาถึงและค่าคอมมิชชัน", "Sign in with your resort account to track guest beach arrivals and commissions.")}
        action={<Button onClick={() => openAuth("/partner/resort")}>{t("เข้าสู่ระบบรีสอร์ท", "Resort sign in")}</Button>}
      />
    );
  }

  const totalComm = arrivals.reduce((s, tr) => s + tr.pricing.resortCommission, 0);
  const tryOnCount = arrivals.reduce((s, tr) => s + tr.cart.tryOn.length, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 rounded-2xl bg-brand-800 p-6 text-white sm:flex-row sm:items-center">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-200">
            <Building2 className="h-3.5 w-3.5" /> Resort Partner Dashboard
          </p>
          <h1 className="mt-1 text-2xl font-bold">{stay.name}</h1>
          <p className="mt-0.5 text-sm text-brand-100">{l(stay.beach)} · {l(stay.dropPoint)}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const url = `${window.location.origin}/r/${stay.slug}`;
              const msg = `สวัสดีครับ ขอบคุณที่จองห้องพักกับ ${stay.name} 🌴 เพื่อความสะดวกในการเดินทางจากสนามบินหาดใหญ่ถึงหน้าหาดรีสอร์ท (รถไฟฟ้า Hong Move EV + สปีดโบ๊ท 1-QR ไม่ต้องต่อคิว + เรือหางยาวส่งถึงหน้าหาด) สามารถจองและซิงค์เวลาไฟล์ทบินได้ที่ลิงก์นี้ครับ: ${url}`;
              navigator.clipboard?.writeText(msg);
              toast("success", t("คัดลอกข้อความสำเร็จรูป (TH) พร้อมส่งให้แขกแล้ว", "Thai guest message copied"));
            }}
          >
            <Copy className="h-4 w-4" />
            {t("คัดลอกข้อความส่งแขก (TH)", "Copy TH Message")}
          </Button>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              const url = `${window.location.origin}/r/${stay.slug}`;
              const msg = `Welcome to ${stay.name}! Book your flight-synced Hong Move 100% EV airport transfer, 1-QR Fast-Track speedboat and direct longtail landing right to our beach here: ${url}`;
              navigator.clipboard?.writeText(msg);
              toast("success", t("คัดลอกข้อความภาษาอังกฤษ (EN) แล้ว", "English guest message copied"));
            }}
          >
            <Copy className="h-4 w-4" />
            Copy EN
          </Button>
          <Button size="sm" variant="accent" href={`/r/${stay.slug}`}>
            <ExternalLink className="h-4 w-4" />
            {t("ดูหน้าจองแขก", "Preview")}
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("แขกที่จองผ่าน Seatoo", "Arrivals via Seatoo")}</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 tabular">{arrivals.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("ค่าคอมมิชชันสะสม (8%)", "Accrued commission (8%)")}</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular">{thb(totalComm)}</p>
        </Card>
        <Card className="p-5">
          <p className="text-xs text-slate-500">{t("คำขอลองสินค้า Try-on", "Try-on requests")}</p>
          <p className="mt-1 text-2xl font-bold text-brand-800 tabular">{tryOnCount}</p>
        </Card>
      </div>

      {/* Upcoming Beachfront Arrivals */}
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Ship className="h-4 w-4 text-brand-700" />
            {t("ตารางแขกถึงหน้าหาดรีสอร์ท", "Beachfront arrival schedule")}
          </h2>
        </div>
        <div className="divide-y divide-slate-100">
          {arrivals.length === 0 ? (
            <p className="p-6 text-sm text-slate-500">{t("ยังไม่มีแขกที่กำลังจะเดินทางมา", "No upcoming arrivals")}</p>
          ) : (
            arrivals.map((tr) => (
              <div key={tr.code} className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <div className="flex items-center gap-2">
                    <Link href={`/trips/${tr.code}`} className="font-mono text-sm font-bold text-brand-800 hover:underline">
                      {tr.code}
                    </Link>
                    <Badge tone={tr.status === "completed" ? "neutral" : "brand"}>{tr.status}</Badge>
                    {tr.cart.tryOn.length > 0 && (
                      <Badge tone="coral">
                        <Shirt className="h-3 w-3" /> {tr.cart.tryOn.length} try-on
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 text-sm font-semibold text-slate-900">
                    {tr.contact.name} · {tr.travelers} {t("ท่าน", "pax")}
                  </p>
                  <p className="text-xs text-slate-500">
                    {fmtDate(tr.date, lang)} · {t("ถึงหน้าหาด", "Beach arrival")} {tr.schedule?.beachArrive ?? "13:20"}
                  </p>
                </div>
                <div className="text-left sm:text-right">
                  <p className="text-xs text-slate-500">{t("คอมมิชชันรีสอร์ท", "Commission")}</p>
                  <p className="text-sm font-bold text-emerald-700 tabular">{thb(tr.pricing.resortCommission)}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      {/* Try-on stock placed at resort */}
      <Card className="p-5 space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">{t("สินค้า Try-on ที่ฝากวางที่รีสอร์ท", "Try-on items hosted at front desk")}</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          {TRY_ON.map((item) => (
            <div key={item.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-3.5 text-sm">
              <div>
                <p className="text-xs font-semibold text-brand-700">{item.brand}</p>
                <p className="font-medium text-slate-900">{l(item.name)}</p>
              </div>
              <Badge tone="success">{t("พร้อมให้ลอง", "In stock")}</Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
