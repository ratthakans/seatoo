"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Calendar,
  CheckCircle2,
  Clock,
  CloudOff,
  Compass,
  MapPin,
  MessageCircle,
  Phone,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Star,
  WifiOff,
} from "lucide-react";
import { addDays } from "@seatoo/domain/clock";
import { loc, thb } from "@seatoo/domain/format";
import { getNextBriefingVoucher, type MarketplaceOrder, type OrderVoucher } from "@seatoo/domain/orders";
import type { Lang } from "@seatoo/domain/types";
import { QrSvg } from "@/components/shared/qr-code";
import { useToast } from "@/components/shared/providers";

function voucherTheme(color: OrderVoucher["color"], lang: Lang) {
  if (color === "navy") {
    return {
      headerBg: "bg-brand-900 text-white",
      ring: "border-brand-900/20",
      pill: "bg-white/15 text-brand-100",
      label: lang === "th" ? "ตั๋วรถ–เรือ · NAVY PASS" : "TRANSFER · NAVY PASS",
    };
  }
  if (color === "teal") {
    return {
      headerBg: "bg-[#0D7377] text-white",
      ring: "border-[#0D7377]/25",
      pill: "bg-white/15 text-teal-50",
      label: lang === "th" ? "ดำน้ำ & กิจกรรม · TEAL PASS" : "SEA EXPERIENCE · TEAL PASS",
    };
  }
  return {
    headerBg: "bg-[#9A6329] text-white",
    ring: "border-[#9A6329]/25",
    pill: "bg-white/15 text-amber-50",
    label: lang === "th" ? "ที่พักริมทะเล · SAND PASS" : "ISLAND STAY · SAND PASS",
  };
}

/**
 * SEATOO v10.1 Phase 2 — Color-Coded Offline QR Trip Wallet + Tomorrow's Briefing.
 * Caches full order JSON in localStorage so guests can display every QR voucher even without signal at sea.
 */
export function OrderWalletClient({
  initialOrder,
  orderCode,
  lang,
  todayIso,
}: {
  initialOrder: MarketplaceOrder | null;
  orderCode: string;
  lang: Lang;
  todayIso: string;
}) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const toast = useToast();
  const [order, setOrder] = useState<MarketplaceOrder | null>(initialOrder);
  const [offlineMode, setOfflineMode] = useState(false);
  const [busyPay, setBusyPay] = useState(false);
  const [busyResched, setBusyResched] = useState<string | null>(null);
  const [reviewedCodes, setReviewedCodes] = useState<Record<string, boolean>>({});
  const [reviewDraft, setReviewDraft] = useState<Record<string, { rating: number; comment: string }>>({});
  const [busyReview, setBusyReview] = useState<string | null>(null);

  const cacheKey = `seatoo_order_wallet_${orderCode.toUpperCase()}`;

  useEffect(() => {
    if (initialOrder) {
      try {
        window.localStorage.setItem(cacheKey, JSON.stringify(initialOrder));
      } catch {
        /* ignore */
      }
      return;
    }
    // Offline fallback: hydrate from localStorage if server was unreachable or cold
    try {
      const cached = window.localStorage.getItem(cacheKey);
      if (cached) {
        setOrder(JSON.parse(cached) as MarketplaceOrder);
        setOfflineMode(true);
      }
    } catch {
      /* ignore */
    }
  }, [initialOrder, cacheKey]);

  async function refresh() {
    try {
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(orderCode)}`);
      if (!res.ok) throw new Error("fetch_failed");
      const data = await res.json();
      if (data?.order) {
        setOrder(data.order);
        setOfflineMode(false);
        try {
          window.localStorage.setItem(cacheKey, JSON.stringify(data.order));
        } catch {
          /* ignore */
        }
      }
    } catch {
      setOfflineMode(true);
      toast("info", t("กำลังแสดงตั๋วจากโหมดออฟไลน์", "Showing cached offline Trip Wallet"));
    }
  }

  async function completePayment(method: "promptpay" | "card") {
    setBusyPay(true);
    try {
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(orderCode)}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method }),
      });
      const data = await res.json();
      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
        return;
      }
      if (data.order) {
        setOrder(data.order);
        window.localStorage.setItem(cacheKey, JSON.stringify(data.order));
        toast("success", t("ชำระเงินสำเร็จ! ออก QR Wallet ครบแล้ว", "Payment confirmed! All QR passes issued."));
      }
    } finally {
      setBusyPay(false);
    }
  }

  async function weatherReschedule(voucher: OrderVoucher) {
    const nextDate = addDays(voucher.date, 1);
    setBusyResched(voucher.voucherCode);
    try {
      const res = await fetch(`/api/v1/orders/${encodeURIComponent(orderCode)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ voucherCode: voucher.voucherCode, date: nextDate }),
      });
      const data = await res.json();
      if (res.ok && data.order) {
        setOrder(data.order);
        window.localStorage.setItem(cacheKey, JSON.stringify(data.order));
        toast("success", t(`เลื่อนวันกิจกรรมเป็น ${nextDate} ฟรีเรียบร้อย`, `Rescheduled free to ${nextDate} (Weather Promise)`));
      }
    } finally {
      setBusyResched(null);
    }
  }

  async function submitReview(v: OrderVoucher) {
    const draft = reviewDraft[v.voucherCode] ?? { rating: 5, comment: "" };
    if (draft.comment.trim().length < 3) {
      toast("error", t("กรุณาเขียนความประทับใจสั้นๆ อย่างน้อย 3 ตัวอักษร", "Please write a short comment (3+ chars)."));
      return;
    }
    setBusyReview(v.voucherCode);
    try {
      const res = await fetch("/api/v1/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderCode,
          voucherCode: v.voucherCode,
          rating: draft.rating,
          comment: draft.comment.trim(),
        }),
      });
      if (res.ok || res.status === 409) {
        setReviewedCodes((p) => ({ ...p, [v.voucherCode]: true }));
        toast(
          "success",
          res.status === 409
            ? t("คุณได้รีวิวรายการนี้แล้ว", "You already reviewed this pass")
            : t("ขอบคุณสำหรับรีวิว! รับโบนัส +100 SEATOO Points เรียบร้อย", "Thank you! +100 SEATOO Points awarded."),
        );
      }
    } finally {
      setBusyReview(null);
    }
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl font-extrabold text-brand-900">{t("ไม่พบข้อมูลทริปนี้", "Trip Order not found")}</h1>
        <p className="mt-2 text-sm text-neutral-600">{t(`รหัสออเดอร์: ${orderCode}`, `Order code: ${orderCode}`)}</p>
        <Link href="/explore" className="mt-6 inline-flex h-11 items-center rounded-xl bg-brand-900 px-5 text-sm font-bold text-white">
          {t("กลับไปหน้าสำรวจ", "Back to Explore")}
        </Link>
      </div>
    );
  }

  const nextBriefing = getNextBriefingVoucher(order, todayIso);

  return (
    <div className="mx-auto max-w-5xl space-y-8 px-4 py-8 sm:px-6 sm:py-12">
      {/* Wallet Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-hairline pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand-900 px-3 py-1 font-mono text-xs font-extrabold text-white">{order.code}</span>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold ${
                order.status === "confirmed" ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {order.status === "confirmed"
                ? t("ยืนยันแล้ว · QR พร้อมใช้งาน", "Confirmed · QR Wallet Ready")
                : t("รอชำระเงิน", "Pending payment")}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full border border-stone-hairline bg-linen px-2.5 py-1 text-[11px] font-bold text-brand-800">
              <WifiOff className="h-3 w-3" />
              {t("บันทึกออฟไลน์แล้ว", "Saved Offline")}
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-brand-900 sm:text-3xl">
            {t("SEATOO Trip Wallet ของคุณ", "Your SEATOO Trip Wallet")}
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {order.contact.name} · {order.contact.phone} ·{" "}
            {t(`ยอดชำระสุทธิ ${thb(order.pricing.totalThb)}`, `Total paid ${thb(order.pricing.totalThb)}`)}
            {order.pricing.bundleDiscountThb > 0 && (
              <span className="ml-2 font-bold text-emerald-700">
                ({t(`ประหยัด Bundle ${thb(order.pricing.bundleDiscountThb)}`, `Saved ${thb(order.pricing.bundleDiscountThb)} Bundle`)})
              </span>
            )}
            {(order.pointsEarned ?? 0) > 0 && (
              <span className="ml-2 inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-extrabold text-brand-800">
                <Sparkles className="h-3 w-3 text-coral-600" />+{order.pointsEarned?.toLocaleString()} SEATOO pts
              </span>
            )}
          </p>
        </div>

        <button
          type="button"
          onClick={refresh}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-stone-hairline bg-white px-3.5 text-xs font-bold text-brand-900 transition hover:bg-linen"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          {t("อัปเดตสถานะ", "Refresh")}
        </button>
      </div>

      {offlineMode && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-950">
          <CloudOff className="h-4 w-4 shrink-0 text-amber-600" />
          {t(
            "โหมดออฟไลน์ — แสดง QR Wallet ที่บันทึกไว้ในเครื่อง ใช้สแกนขึ้นรถ–เรือและเข้าทริปได้โดยไม่ต้องมีสัญญาณอินเทอร์เน็ต",
            "Offline Mode — showing your locally cached QR Wallet. Every QR scans cleanly without mobile signal.",
          )}
        </div>
      )}

      {/* Pending Payment Recovery */}
      {order.status === "pending_payment" && (
        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-6">
          <h2 className="text-lg font-extrabold text-brand-900">{t("ยังชำระเงินไม่เสร็จสิ้น", "Complete payment to unlock QR passes")}</h2>
          <p className="mt-1 text-sm text-neutral-700">
            {t(
              `ชำระเงินครั้งเดียว ${thb(order.pricing.totalThb)} เพื่อออก QR แยกสีครบทั้ง ${order.items.length} รายการ`,
              `Pay ${thb(order.pricing.totalThb)} once to issue all ${order.items.length} color-coded QR passes.`,
            )}
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              type="button"
              disabled={busyPay}
              onClick={() => completePayment("promptpay")}
              className="inline-flex h-11 items-center rounded-xl bg-coral-600 px-5 text-sm font-bold text-white hover:bg-coral-700 disabled:opacity-60"
            >
              {t("ชำระด้วย PromptPay QR", "Pay with PromptPay QR")}
            </button>
            <button
              type="button"
              disabled={busyPay}
              onClick={() => completePayment("card")}
              className="inline-flex h-11 items-center rounded-xl bg-brand-900 px-5 text-sm font-bold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {t("ชำระด้วยบัตรเครดิต/เดบิต", "Pay by Card (Stripe)")}
            </button>
          </div>
        </div>
      )}

      {/* Tomorrow's Briefing Card */}
      {order.status === "confirmed" && nextBriefing && (
        <section className="overflow-hidden rounded-3xl border border-brand-200 bg-gradient-to-br from-brand-900 via-brand-900 to-[#0B4B5F] p-6 text-white shadow-pop">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-brand-100">
              <Compass className="h-3.5 w-3.5 text-coral-400" />
              {t("Tomorrow's Briefing · ภารกิจถัดไปของคุณ", "Tomorrow's Briefing · Up Next")}
            </span>
            <span className="font-mono text-xs font-bold text-brand-200">
              {nextBriefing.date} · {nextBriefing.briefing.meetingTime}
            </span>
          </div>

          <div className="mt-4 grid gap-6 md:grid-cols-12">
            <div className="space-y-3 md:col-span-7">
              <h2 className="text-xl font-extrabold leading-snug sm:text-2xl">{loc(nextBriefing.title, lang)}</h2>
              <p className="flex items-start gap-2 text-sm text-brand-100">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-coral-400" />
                <span>{loc(nextBriefing.briefing.pickupSpot, lang)}</span>
              </p>
              <p className="text-xs leading-relaxed text-brand-200">{loc(nextBriefing.briefing.operatorNote, lang)}</p>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <a
                  href={nextBriefing.briefing.conciergeWhatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-[#25D366] px-4 text-xs font-bold text-white shadow-xs hover:opacity-95"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp Concierge
                </a>
                <a
                  href={`tel:${nextBriefing.briefing.conciergePhone}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-white/15 px-4 text-xs font-bold text-white hover:bg-white/25"
                >
                  <Phone className="h-4 w-4" />
                  {nextBriefing.briefing.conciergePhone}
                </a>
              </div>
            </div>

            <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-xs md:col-span-5">
              <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-brand-200">
                {t("เช็กลิสต์เตรียมตัวก่อนออกเดินทาง", "Pre-departure checklist")}
              </p>
              <ul className="space-y-2 text-xs leading-relaxed text-white/95">
                {nextBriefing.briefing.checklist.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    <span>{loc(item, lang)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>
      )}

      {/* Smart Park-Fee 5-Day Reminder */}
      {order.parkPassDedup.applies && (
        <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <div>
            <p className="font-extrabold">
              {t("บัตรอุทยานตะรุเตา 5 วันของคุณใช้ได้ครบทุกทริปด้านล่าง", "Your 5-Day Tarutao Park Pass covers all trips below")}
            </p>
            <p className="mt-0.5 text-xs text-emerald-800">
              {t(
                `เก็บใบเสร็จอุทยานที่ซื้อวันแรก (${order.parkPassDedup.firstDate}) ไว้แสดงกับกัปตันเรือในทริปดำน้ำจนถึง ${order.parkPassDedup.validUntil}`,
                `Keep the park ticket issued on ${order.parkPassDedup.firstDate} and show it to your snorkel captains through ${order.parkPassDedup.validUntil}.`,
              )}
            </p>
          </div>
        </div>
      )}

      {/* Day-by-Day Color-Coded QR Vouchers */}
      {order.vouchers.length > 0 && (
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-extrabold text-brand-900">
              {t(`บัตรผ่าน QR แยกสีตามหมวด (${order.vouchers.length} ใบ)`, `Color-Coded QR Passes (${order.vouchers.length})`)}
            </h2>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              <span className="inline-flex items-center gap-1 rounded-full bg-brand-900 px-2.5 py-0.5 text-white">Navy = Transfer</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#0D7377] px-2.5 py-0.5 text-white">Teal = Sea Trip</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#9A6329] px-2.5 py-0.5 text-white">Sand = Stay</span>
            </div>
          </div>

          <div className="grid gap-6">
            {order.vouchers.map((v) => {
              const theme = voucherTheme(v.color, lang);
              return (
                <article key={v.voucherCode} className={`overflow-hidden rounded-3xl border ${theme.ring} bg-white shadow-card`}>
                  {/* Color-Coded Pass Header */}
                  <div className={`flex flex-wrap items-center justify-between gap-3 px-6 py-4 ${theme.headerBg}`}>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className={`rounded-full px-3 py-0.5 text-[11px] font-extrabold tracking-wide ${theme.pill}`}>
                        {theme.label}
                      </span>
                      <span className="font-mono text-xs font-bold opacity-90">{v.voucherCode}</span>
                    </div>
                    <span className="rounded-full bg-white px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-brand-900">
                      {v.status === "redeemed" ? t("สแกนใช้งานแล้ว ✓", "REDEEMED ✓") : t("พร้อมใช้งาน ✓", "ISSUED ✓")}
                    </span>
                  </div>

                  {/* Pass Body + Crisp Offline QR */}
                  <div className="grid gap-6 p-6 md:grid-cols-12 md:items-center">
                    <div className="space-y-3 md:col-span-8">
                      <div>
                        <h3 className="text-lg font-extrabold text-brand-900 sm:text-xl">{loc(v.title, lang)}</h3>
                        <p className="text-sm font-semibold text-neutral-600">{loc(v.optionName, lang)}</p>
                      </div>

                      <div className="grid gap-2.5 rounded-2xl bg-linen p-4 text-xs sm:grid-cols-3">
                        <div>
                          <p className="font-semibold text-neutral-500">{t("วันที่", "Date")}</p>
                          <p className="mt-0.5 flex items-center gap-1 font-extrabold text-brand-900">
                            <Calendar className="h-3.5 w-3.5 text-brand-700" />
                            {v.date}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-neutral-500">{t("เวลานัด", "Meeting time")}</p>
                          <p className="mt-0.5 flex items-center gap-1 font-extrabold text-brand-900">
                            <Clock className="h-3.5 w-3.5 text-brand-700" />
                            {v.briefing.meetingTime}
                          </p>
                        </div>
                        <div>
                          <p className="font-semibold text-neutral-500">
                            {v.unit === "night" ? t("จำนวนคืน", "Nights") : t("จำนวนท่าน", "Travellers")}
                          </p>
                          <p className="mt-0.5 font-extrabold text-brand-900">
                            {v.pax} {v.unit === "night" ? t("คืน", "nights") : t("ท่าน", "guests")} · {thb(v.lineTotalThb)}
                          </p>
                        </div>
                      </div>

                      <p className="flex items-start gap-2 text-xs text-neutral-700">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                        <span>
                          <strong>{t("จุดนัดพบ:", "Meeting point:")}</strong> {loc(v.meetingPoint, lang)}
                        </span>
                      </p>

                      <p className="flex items-start gap-2 text-xs text-neutral-600">
                        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{loc(v.weatherPromise, lang)}</span>
                      </p>

                      {v.kind === "activity" && v.status === "issued" && (
                        <div className="pt-1">
                          <button
                            type="button"
                            disabled={busyResched === v.voucherCode}
                            onClick={() => weatherReschedule(v)}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#0D7377]/30 bg-teal-50/70 px-3.5 text-xs font-bold text-[#0D7377] transition hover:bg-teal-100 disabled:opacity-50"
                          >
                            <RefreshCw className="h-3.5 w-3.5" />
                            {busyResched === v.voucherCode
                              ? t("กำลังเลื่อนวัน...", "Rescheduling...")
                              : t(
                                  `Weather Promise: เลื่อนวันฟรีเป็น ${addDays(v.date, 1)}`,
                                  `Weather Promise: Move free to ${addDays(v.date, 1)}`,
                                )}
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-stone-hairline bg-linen/70 p-4 md:col-span-4">
                      <QrSvg value={v.voucherCode} label={`QR ${v.voucherCode}`} className="h-40 w-40 shadow-xs" />
                      <p className="mt-2 font-mono text-xs font-extrabold text-brand-900">{v.voucherCode}</p>
                      <p className="mt-0.5 text-center text-[11px] text-neutral-500">
                        {t("ยื่น QR นี้ให้คนขับ / กัปตัน / ฟร้อนท์สแกน", "Show to driver / captain / front desk")}
                      </p>
                    </div>
                  </div>

                  {/* Verified Post-Trip Review (+100 SEATOO Points) */}
                  <div className="border-t border-stone-hairline bg-linen/50 px-6 py-4">
                    {reviewedCodes[v.voucherCode] ? (
                      <p className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" />
                        {t(
                          "ส่งรีวิวยืนยันตัวตนแล้ว · รับโบนัส +100 SEATOO Points เรียบร้อย!",
                          "Verified review submitted · +100 SEATOO Points awarded!",
                        )}
                      </p>
                    ) : (
                      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
                        <div className="flex items-center gap-1">
                          {[1, 2, 3, 4, 5].map((star) => {
                            const current = reviewDraft[v.voucherCode]?.rating ?? 5;
                            return (
                              <button
                                key={star}
                                type="button"
                                onClick={() =>
                                  setReviewDraft((p) => ({
                                    ...p,
                                    [v.voucherCode]: { rating: star, comment: p[v.voucherCode]?.comment ?? "" },
                                  }))
                                }
                                aria-label={`${star} stars`}
                                className="p-0.5"
                              >
                                <Star className={`h-4 w-4 ${star <= current ? "fill-amber-400 text-amber-400" : "text-neutral-300"}`} />
                              </button>
                            );
                          })}
                        </div>
                        <input
                          type="text"
                          value={reviewDraft[v.voucherCode]?.comment ?? ""}
                          onChange={(e) =>
                            setReviewDraft((p) => ({
                              ...p,
                              [v.voucherCode]: { rating: p[v.voucherCode]?.rating ?? 5, comment: e.target.value },
                            }))
                          }
                          placeholder={t(
                            "รีวิวทริปนี้หลังเดินทาง รับ +100 SEATOO Points...",
                            "Share a post-trip review to earn +100 SEATOO Points...",
                          )}
                          className="h-9 flex-1 rounded-xl border border-stone-hairline bg-white px-3 text-xs outline-none focus:border-brand-700"
                        />
                        <button
                          type="button"
                          disabled={busyReview === v.voucherCode}
                          onClick={() => submitReview(v)}
                          className="inline-flex h-9 shrink-0 items-center justify-center rounded-xl bg-brand-900 px-3.5 text-xs font-bold text-white transition hover:bg-brand-800 disabled:opacity-50"
                        >
                          {busyReview === v.voucherCode ? t("กำลังส่ง...", "Sending...") : t("ส่งรีวิว (+100 แต้ม)", "Submit (+100 pts)")}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
