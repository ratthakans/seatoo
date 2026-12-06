"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Check, MessageCircle, Minus, Plus, ShieldCheck, Sparkles, Users } from "lucide-react";
import { loc, thb } from "@seatoo/domain/format";
import { perPersonPrice, type CatalogItem } from "@seatoo/domain/marketplace";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import type { Lang } from "@seatoo/domain/types";

/**
 * Interactive Klook-grade Product Detail Page (PDP) Booking Card:
 * - Date & Traveller stepper
 * - Package Options selector with LIVE Auto Per-Person Math (highlights when private boat beats join-in!)
 * - Zero raw partner phone leaks (Pre-Payment Contact Masking: routes non-instant inquiries via SEATOO Concierge).
 */
export function ItemDetailBookingCard({ item, lang, defaultDate }: { item: CatalogItem; lang: Lang; defaultDate: string }) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const [selectedOptId, setSelectedOptId] = useState(item.options[0]?.id ?? "");
  const [pax, setPax] = useState(2);
  const [date, setDate] = useState(defaultDate);

  const selectedOpt = item.options.find((o) => o.id === selectedOptId) ?? item.options[0];
  const calc = selectedOpt
    ? perPersonPrice(selectedOpt, pax)
    : { totalThb: item.priceFrom * pax, perPersonThb: item.priceFrom, boatsNeeded: 1 };

  // Find lowest per-person option for Auto Per-Person Math comparison badge!
  const joinOption = item.options.find((o) => o.unit === "person");
  const isDirectBook = item.slug === "hdy-lipe-roundtrip" || (item.kind === "stay" && selectedOpt?.id === "transfer-to-resort");

  const directHref =
    item.slug === "hdy-lipe-roundtrip"
      ? `/book?date=${encodeURIComponent(date)}&pax=${pax}`
      : item.directBookHref
        ? `${item.directBookHref}?date=${encodeURIComponent(date)}&pax=${pax}`
        : `/book?date=${encodeURIComponent(date)}&pax=${pax}`;

  const waDigits = SUPPORT_WHATSAPP.replace(/\D/g, "");
  const waText = t(
    `สวัสดี SEATOO ต้องการจอง "${item.title.th}" · แพ็กเกจ: ${selectedOpt?.name.th ?? ""} · วันที่ ${date} · ${pax} ท่าน (ประมาณ ${thb(calc.totalThb)})`,
    `Hi SEATOO, I'd like to book "${item.title.en}" · Option: ${selectedOpt?.name.en ?? ""} · Date: ${date} · ${pax} guests (est. ${thb(calc.totalThb)})`,
  );

  return (
    <div className="rounded-3xl border border-stone-hairline bg-white p-6 shadow-card">
      <div className="flex items-baseline justify-between gap-2 border-b border-stone-hairline pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{t("ราคารวมประมาณการ", "Estimated total")}</p>
          <p className="mt-0.5 text-3xl font-extrabold text-brand-900 tabular">{thb(calc.totalThb)}</p>
        </div>
        <div className="text-right text-xs text-neutral-500">
          <p className="font-bold text-brand-700 tabular">
            {thb(calc.perPersonThb)} {selectedOpt?.unit === "night" ? t("/ คืน", "/ night") : t("/ ท่าน", "/ person")}
          </p>
          {calc.boatsNeeded > 1 && (
            <p className="text-[11px] text-neutral-500">{t(`${calc.boatsNeeded} ลำ/คัน`, `${calc.boatsNeeded} boats/vans`)}</p>
          )}
        </div>
      </div>

      {/* Date & Pax controls */}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-neutral-600">
            <Calendar className="h-3.5 w-3.5 text-brand-700" />
            {item.kind === "stay" ? t("วันเช็กอิน", "Check-in date") : t("วันเดินทาง", "Travel date")}
          </span>
          <input
            type="date"
            value={date}
            min={defaultDate}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 w-full rounded-xl border border-stone-hairline bg-linen px-3 text-sm font-semibold text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
          />
        </label>
        <div>
          <span className="mb-1 flex items-center gap-1 text-xs font-semibold text-neutral-600">
            <Users className="h-3.5 w-3.5 text-brand-700" />
            {selectedOpt?.unit === "night" ? t("จำนวนคืน", "Nights") : t("จำนวนท่าน", "Travellers")}
          </span>
          <div className="flex h-11 items-center justify-between rounded-xl border border-stone-hairline bg-linen px-2">
            <button
              type="button"
              onClick={() => setPax((p) => Math.max(1, p - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-900 shadow-xs transition hover:bg-brand-50"
              aria-label="Decrease"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="text-sm font-bold text-neutral-900 tabular">{pax}</span>
            <button
              type="button"
              onClick={() => setPax((p) => Math.min(8, p + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-900 shadow-xs transition hover:bg-brand-50"
              aria-label="Increase"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Package Options with LIVE Auto Per-Person Math */}
      <div className="mt-5 space-y-2.5">
        <p className="text-xs font-bold uppercase tracking-[0.12em] text-brand-700">{t("เลือกตัวเลือกแพ็กเกจ", "Choose package option")}</p>
        {item.options.map((opt) => {
          const active = opt.id === selectedOpt?.id;
          const optCalc = perPersonPrice(opt, pax);
          const cheaperPrivate = (opt.unit === "boat" || opt.unit === "group") && joinOption && optCalc.perPersonThb < joinOption.priceThb;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSelectedOptId(opt.id)}
              className={`w-full rounded-2xl border p-3.5 text-left transition ${
                active ? "border-brand-800 bg-brand-50/50 ring-1 ring-brand-800" : "border-stone-hairline bg-white hover:border-brand-300"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-neutral-900">{loc(opt.name, lang)}</span>
                    {opt.tag && (
                      <span className="rounded-full bg-brand-800 px-2 py-0.5 text-[10px] font-bold text-white">{loc(opt.tag, lang)}</span>
                    )}
                  </div>
                  <p className="text-xs text-neutral-500">{loc(opt.description, lang)}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-extrabold text-brand-900 tabular">{thb(opt.priceThb)}</p>
                  <p className="text-[11px] text-neutral-500">
                    {opt.unit === "boat"
                      ? t("/ ลำ", "/ boat")
                      : opt.unit === "group"
                        ? t("/ กลุ่ม", "/ group")
                        : opt.unit === "night"
                          ? t("/ คืน", "/ night")
                          : t("/ ท่าน", "/ pax")}
                  </p>
                </div>
              </div>
              {cheaperPrivate && (
                <p className="mt-2 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                  <Sparkles className="h-3 w-3" />
                  {t(
                    `คุ้มกว่า Join-in! เฉลี่ยเพียง ${thb(optCalc.perPersonThb)}/ท่าน สำหรับ ${pax} ท่าน`,
                    `Cheaper than join-in! Only ${thb(optCalc.perPersonThb)}/person for ${pax} guests`,
                  )}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Primary Coral CTA */}
      <div className="mt-5 space-y-2.5">
        {isDirectBook ? (
          <Link
            href={directHref}
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-coral-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-coral-700"
          >
            {t("จองและยืนยันทันที", "Book with Instant Confirm")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        ) : (
          <a
            href={`https://wa.me/${waDigits}?text=${encodeURIComponent(waText)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-coral-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-coral-700"
          >
            <MessageCircle className="h-4 w-4" />
            {item.confirmation === "instant"
              ? t("จองแพ็กเกจนี้ผ่าน SEATOO Concierge", "Reserve via SEATOO Concierge")
              : t("เช็กว่าง & จองกับ SEATOO (ตอบใน 2 ชม.)", "Check availability via SEATOO (2 h)")}
          </a>
        )}
        {item.kind !== "transfer" && (
          <Link
            href={
              item.resortSlug
                ? `/r/${item.resortSlug}?date=${encodeURIComponent(date)}&pax=${pax}`
                : `/book?date=${encodeURIComponent(date)}&pax=${pax}`
            }
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl border border-stone-hairline bg-linen px-4 text-xs font-bold text-brand-900 transition hover:bg-brand-50"
          >
            {t("ยังไม่มีรถ–เรือ? จอง HDY ↔ หลีเป๊ะ ฿3,400 ไป–กลับ", "Need airport transfer too? Book HDY ↔ Lipe ฿3,400")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        )}
      </div>

      {/* Trust & Park-Pass Reassurance */}
      <div className="mt-4 space-y-1.5 border-t border-stone-hairline pt-4 text-xs text-neutral-600">
        <p className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{loc(item.weatherPromise, lang)}</span>
        </p>
        <p className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
          <span>{loc(item.cancellationPolicy, lang)}</span>
        </p>
      </div>
    </div>
  );
}
