"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Calendar, Check, Minus, Plus, ShieldCheck, ShoppingBag, Sparkles, Users, Waves } from "lucide-react";
import { addDays } from "@seatoo/domain/clock";
import { loc } from "@seatoo/domain/format";
import { perPersonPrice, type CatalogItem } from "@seatoo/domain/marketplace";
import type { SeaDay, SeaReport } from "@seatoo/domain/sea";
import type { Lang } from "@seatoo/domain/types";
import { errorText } from "@seatoo/design-tokens";
import { useCart } from "@/components/shared/cart-provider";
import { useCurrency, useToast } from "@/components/shared/providers";
import { directBookingHref } from "@/components/booking/resort-links";
import { canBook } from "./catalog-display";

function formatShortDay(iso: string, lang: Lang): { dow: string; day: string } {
  const d = new Date(`${iso}T00:00:00+07:00`);
  const dow = d.toLocaleDateString(lang === "th" ? "th-TH" : "en-US", { weekday: "short" });
  const day = d.toLocaleDateString(lang === "th" ? "th-TH" : "en-US", { day: "numeric", month: "short" });
  return { dow, day };
}

function seaBadgeStyle(day?: SeaDay) {
  if (!day) return { dot: "bg-sky-400", labelTh: "อากาศดี", labelEn: "Good", text: "text-sky-700" };
  if (day.level === "calm")
    return {
      dot: "bg-emerald-500",
      labelTh: `${day.waveHeightMaxM}ม. นิ่ง`,
      labelEn: `${day.waveHeightMaxM}m Calm`,
      text: "text-emerald-700",
    };
  if (day.level === "moderate")
    return {
      dot: "bg-amber-500",
      labelTh: `${day.waveHeightMaxM}ม. ปานกลาง`,
      labelEn: `${day.waveHeightMaxM}m Mod`,
      text: "text-amber-700",
    };
  return { dot: "bg-rose-500", labelTh: `${day.waveHeightMaxM}ม. แรง`, labelEn: `${day.waveHeightMaxM}m Rough`, text: "text-rose-700" };
}

type BookingCardProps = { item: CatalogItem; lang: Lang; defaultDate: string; sea?: SeaReport };

/**
 * Booking sidebar on `/item/[slug]`. R-1: a transfer is never added to the cart — it is booked on `/book`
 * (flight check, seats, driver dispatch and guarantee live there), so transfers get `ItemTransferBookCard`.
 */
export function ItemDetailBookingCard(props: BookingCardProps) {
  if (props.item.kind === "transfer") return <ItemTransferBookCard item={props.item} lang={props.lang} defaultDate={props.defaultDate} />;
  return <ItemCartBookingCard {...props} />;
}

/** R-1: the transfer's only call-to-action — `/book` with the date and travellers carried over. */
export function ItemTransferBookCard({ item, lang, defaultDate }: { item: CatalogItem; lang: Lang; defaultDate: string }) {
  const { money } = useCurrency();
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const [date, setDate] = useState(defaultDate);
  const [pax, setPax] = useState(2);
  const href = directBookingHref({ date, pax });

  return (
    <div className="rounded-3xl border border-stone-hairline bg-white p-6 shadow-card" data-testid="item-transfer-book-card">
      <div className="border-b border-stone-hairline pb-4">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{t("เริ่มต้น", "From")}</p>
        <p className="mt-0.5 text-3xl font-extrabold text-brand-900 tabular">
          {money(item.priceFrom)} <span className="text-sm font-bold text-brand-700">{t("/ ท่าน", "/ person")}</span>
        </p>
        <p className="mt-1 text-xs text-neutral-500">
          {t("ราคาสุดท้ายแสดงในหน้าจองก่อนชำระเงิน", "The final price is shown on the booking page before you pay.")}
        </p>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-neutral-500">
            <Calendar className="h-3 w-3 text-brand-700" />
            {t("วันเดินทาง", "Travel date")}
          </span>
          <input
            type="date"
            value={date}
            min={defaultDate}
            onChange={(e) => setDate(e.target.value)}
            className="h-10 w-full rounded-xl border border-stone-hairline bg-linen px-2.5 text-xs font-bold text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
          />
        </label>
        <div>
          <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-neutral-500">
            <Users className="h-3 w-3 text-brand-700" />
            {t("จำนวนท่าน", "Travellers")}
          </span>
          <div className="flex h-10 items-center justify-between rounded-xl border border-stone-hairline bg-linen px-2">
            <button
              type="button"
              onClick={() => setPax((p) => Math.max(1, p - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-900 shadow-xs transition hover:bg-brand-50"
              aria-label={t("ลดจำนวนท่าน", "Fewer travellers")}
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="text-sm font-bold text-neutral-900 tabular">{pax}</span>
            <button
              type="button"
              onClick={() => setPax((p) => Math.min(8, p + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-900 shadow-xs transition hover:bg-brand-50"
              aria-label={t("เพิ่มจำนวนท่าน", "More travellers")}
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      <Link
        href={href}
        data-testid="item-book-transfer"
        className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-coral-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-coral-700 active:scale-[0.99]"
      >
        {t("จองพร้อมใส่เที่ยวบินของคุณ", "Book with your flight")}
        <ArrowRight className="h-4 w-4" />
      </Link>
      <p className="mt-2 text-center text-xs text-neutral-500">{errorText("use_booking_flow", lang)}</p>

      <div className="mt-4 space-y-1.5 border-t border-stone-hairline pt-4 text-xs text-neutral-600">
        <p className="flex items-start gap-2">
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
          <span>{loc(item.cancellationPolicy, lang)}</span>
        </p>
      </div>
    </div>
  );
}

/**
 * Interactive Klook-grade Product Detail Page (PDP) Booking Card (SEATOO v10.1 Phase 2):
 * - Sea-Aware Date Picker (live Open-Meteo wave heights + 7-day strip)
 * - Traveller / Night stepper + LIVE Auto Per-Person Math
 * - Unified Trip Cart integration ("Add to Trip Cart" + "Checkout Now" + Instant Direct Transfer)
 */
function ItemCartBookingCard({ item, lang, defaultDate, sea }: BookingCardProps) {
  const router = useRouter();
  const { addItem } = useCart();
  const { money } = useCurrency();
  const toast = useToast();
  const t = (th: string, en: string) => (lang === "th" ? th : en);

  const [selectedOptId, setSelectedOptId] = useState(item.options[0]?.id ?? "");
  const [pax, setPax] = useState(2);
  const [date, setDate] = useState(defaultDate);
  const [justAdded, setJustAdded] = useState(false);

  const selectedOpt = item.options.find((o) => o.id === selectedOptId) ?? item.options[0];
  const calc = selectedOpt
    ? perPersonPrice(selectedOpt, pax)
    : { totalThb: item.priceFrom * pax, perPersonThb: item.priceFrom, boatsNeeded: 1 };

  const seaByDate = useMemo(() => {
    const map = new Map<string, SeaDay>();
    for (const d of sea?.days ?? []) map.set(d.date, d);
    return map;
  }, [sea]);

  const quickDates = useMemo(() => Array.from({ length: 6 }, (_, i) => addDays(defaultDate, i)), [defaultDate]);
  const selectedSea = seaByDate.get(date);

  // Find lowest per-person option for Auto Per-Person Math comparison badge!
  const joinOption = item.options.find((o) => o.unit === "person");

  function handleAddToCart(goCheckout = false) {
    // GL-2: the page renders ItemEnquireCard for non-bookable items; this is a second guard. R-1: never a transfer.
    if (!selectedOpt || !canBook(item) || item.kind === "transfer") return;
    addItem({
      itemSlug: item.slug,
      optionId: selectedOpt.id,
      date,
      pax,
    });
    if (goCheckout) {
      router.push("/cart");
      return;
    }
    setJustAdded(true);
    toast("success", t("เพิ่มลงตะกร้าทริปแล้ว!", "Added to Trip Cart!"), `${loc(item.title, lang)} · ${date} · ${money(calc.totalThb)}`);
    setTimeout(() => setJustAdded(false), 2600);
  }

  return (
    <div className="rounded-3xl border border-stone-hairline bg-white p-6 shadow-card">
      <div className="flex items-baseline justify-between gap-2 border-b border-stone-hairline pb-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{t("ราคารวม", "Total")}</p>
          <p className="mt-0.5 text-3xl font-extrabold text-brand-900 tabular">{money(calc.totalThb)}</p>
        </div>
        <div className="text-right text-xs text-neutral-500">
          <p className="font-bold text-brand-700 tabular">
            {money(calc.perPersonThb)} {selectedOpt?.unit === "night" ? t("/ คืน", "/ night") : t("/ ท่าน", "/ person")}
          </p>
          {calc.boatsNeeded > 1 && (
            <p className="text-[11px] text-neutral-500">{t(`${calc.boatsNeeded} ลำ/คัน`, `${calc.boatsNeeded} boats/vans`)}</p>
          )}
        </div>
      </div>

      {/* Sea-Aware Date Picker (Live Wave Forecast Strip + Custom Date Input) */}
      <div className="mt-4 space-y-2">
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-xs font-bold text-neutral-700">
            <Waves className="h-3.5 w-3.5 text-brand-700" />
            {item.kind === "stay"
              ? t("วันเช็กอิน (Sea-Aware)", "Check-in date (Sea-Aware)")
              : t("เลือกวันเดินทาง (พยากรณ์คลื่นสด)", "Sea-Aware Date Picker")}
          </span>
          {selectedSea && (
            <span className={`inline-flex items-center gap-1 text-[11px] font-bold ${seaBadgeStyle(selectedSea).text}`}>
              <span className={`h-2 w-2 rounded-full ${seaBadgeStyle(selectedSea).dot}`} />
              {lang === "th" ? seaBadgeStyle(selectedSea).labelTh : seaBadgeStyle(selectedSea).labelEn}
            </span>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
          {quickDates.map((d) => {
            const active = d === date;
            const info = formatShortDay(d, lang);
            const sDay = seaByDate.get(d);
            const badge = seaBadgeStyle(sDay);
            return (
              <button
                key={d}
                type="button"
                onClick={() => setDate(d)}
                className={`flex flex-col items-center rounded-xl border px-1.5 py-2 text-center transition ${
                  active
                    ? "border-brand-900 bg-brand-900 text-white shadow-xs"
                    : "border-stone-hairline bg-linen/70 text-neutral-800 hover:border-brand-300 hover:bg-white"
                }`}
              >
                <span className={`text-[10px] font-semibold ${active ? "text-brand-200" : "text-neutral-500"}`}>{info.dow}</span>
                <span className="text-xs font-extrabold tabular">{info.day}</span>
                <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-bold">
                  <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                  <span className={active ? "text-brand-100" : badge.text}>
                    {sDay ? `${sDay.waveHeightMaxM}m` : sea?.season === "high" ? t("สวย", "Hi") : t("ดู", "Est")}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <label className="block">
            <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-neutral-500">
              <Calendar className="h-3 w-3 text-brand-700" />
              {t("หรือเลือกวันอื่น", "Or pick another date")}
            </span>
            <input
              type="date"
              value={date}
              min={defaultDate}
              onChange={(e) => setDate(e.target.value)}
              className="h-10 w-full rounded-xl border border-stone-hairline bg-linen px-2.5 text-xs font-bold text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
            />
          </label>
          <div>
            <span className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-neutral-500">
              <Users className="h-3 w-3 text-brand-700" />
              {selectedOpt?.unit === "night" ? t("จำนวนคืน", "Nights") : t("จำนวนท่าน", "Travellers")}
            </span>
            <div className="flex h-10 items-center justify-between rounded-xl border border-stone-hairline bg-linen px-2">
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
                  <p className="text-sm font-extrabold text-brand-900 tabular">{money(opt.priceThb)}</p>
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
                    `คุ้มกว่า Join-in! เฉลี่ยเพียง ${money(optCalc.perPersonThb)}/ท่าน สำหรับ ${pax} ท่าน`,
                    `Cheaper than join-in! Only ${money(optCalc.perPersonThb)}/person for ${pax} guests`,
                  )}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {/* Primary Coral CTA — Unified Trip Cart */}
      <div className="mt-5 space-y-2.5">
        <button
          type="button"
          onClick={() => handleAddToCart(false)}
          className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-coral-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-coral-700 active:scale-[0.99]"
        >
          {justAdded ? <Check className="h-4 w-4" /> : <ShoppingBag className="h-4 w-4" />}
          {justAdded ? t("เพิ่มลงตะกร้าทริปเรียบร้อย!", "Added to Trip Cart!") : t("เพิ่มลงตะกร้าทริป", "Add to Trip Cart")}
        </button>

        <button
          type="button"
          onClick={() => handleAddToCart(true)}
          className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-xl bg-brand-900 px-4 text-xs font-bold text-white transition hover:bg-brand-800"
        >
          {t("จองและไปหน้าชำระเงินเลย", "Instant Checkout Now")}
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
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
