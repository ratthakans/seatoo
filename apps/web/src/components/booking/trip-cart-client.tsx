"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CreditCard,
  Info,
  Minus,
  Plus,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Sparkles,
  Trash2,
} from "lucide-react";
import { addDays } from "@seatoo/domain/clock";
import { loc, thb } from "@seatoo/domain/format";
import { calculatePointsEarned } from "@seatoo/domain/loyalty";
import type { CatalogKind } from "@seatoo/domain/marketplace";
import { evaluateCart } from "@seatoo/domain/orders";
import type { Lang } from "@seatoo/domain/types";
import { useCart } from "@/components/shared/cart-provider";
import { useCurrency, useSessionUser, useToast } from "@/components/shared/providers";
import { Img } from "@/components/shared/ui";
import { errorText } from "@seatoo/design-tokens";
import { rejectedSlugs, showBundleUpsell, splitCart, upsellIfBookable } from "@/components/website/cart-rules";
import { EnquireOnWhatsApp } from "@/components/website/enquire-whatsapp";
import { directBookingHref } from "./resort-links";

const RECENT_ORDERS_KEY = "seatoo_recent_orders_v1";

function kindStyle(kind: CatalogKind, lang: Lang) {
  if (kind === "transfer") {
    return {
      border: "border-l-brand-900",
      badge: "bg-brand-900 text-white",
      label: lang === "th" ? "ตั๋วรถ–เรือ · Navy QR" : "Transfer · Navy QR",
    };
  }
  if (kind === "activity") {
    return {
      border: "border-l-[#0D7377]",
      badge: "bg-[#0D7377] text-white",
      label: lang === "th" ? "ดำน้ำ & กิจกรรม · Teal QR" : "Sea Trip · Teal QR",
    };
  }
  return {
    border: "border-l-[#B77B3A]",
    badge: "bg-[#B77B3A] text-white",
    label: lang === "th" ? "ที่พักริมทะเล · Sand QR" : "Island Stay · Sand QR",
  };
}

export function TripCartClient({ lang, defaultDate }: { lang: Lang; defaultDate: string }) {
  const router = useRouter();
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const { items, addItem, removeItem, updateItemDate, updateItemPax, clearCart, hydrated } = useCart();
  const { user } = useSessionUser();
  const { currency, money } = useCurrency();
  const toast = useToast();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [idNumber, setIdNumber] = useState("");
  const [nationality, setNationality] = useState<"TH" | "INTL">(lang === "th" ? "TH" : "INTL");
  const [method, setMethod] = useState<"promptpay" | "card" | "express">("promptpay");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // GL-2: lines saved before only signed partners became bookable. R-1: the core transfer is booked on /book only.
  // Neither is ever sent to checkout; the server's 409 lists (notBookable / use_booking_flow) have the final say.
  const [serverRejected, setServerRejected] = useState<string[]>([]);
  const [serverBookingFlow, setServerBookingFlow] = useState<string[]>([]);
  const { payable, bookingFlow, stale } = useMemo(
    () => splitCart(items, { notBookable: serverRejected, useBookingFlow: serverBookingFlow }),
    [items, serverRejected, serverBookingFlow],
  );

  /** After payment: drop only the lines that were paid; transfer / not-bookable reminders stay in the cart. */
  function clearPaidLines() {
    if (bookingFlow.length === 0 && stale.length === 0) return clearCart();
    for (const line of payable) if (line.id) removeItem(line.id);
  }
  // Totals, discounts and conflicts for the payable lines only — computed by the domain, not by this screen.
  const evaluation = useMemo(() => evaluateCart(payable), [payable]);

  // GL-3: points can't be redeemed for now (POINTS_REDEMPTION_ENABLED = false) — guests still earn them.
  const payableThb = Math.max(0, evaluation.totalThb);
  const pointsToEarn = calculatePointsEarned(payableThb);
  const bundleUpsell = showBundleUpsell(evaluation.nextBundleHint);
  const upsellSnorkel = upsellIfBookable("lipe-4-island-inner-snorkel");
  const bookTransferHref = directBookingHref({ date: evaluation.lines[0]?.date ?? defaultDate, pax: evaluation.lines[0]?.pax });

  const bookingFlowNotice = bookingFlow.length > 0 && (
    <div
      className="space-y-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-sm text-brand-950"
      data-testid="cart-use-booking-flow"
    >
      <div className="flex items-start gap-3">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
        <div>
          <p className="font-extrabold">{t("รถ+เรือ จองที่หน้าจอง ไม่ใช่ตะกร้า", "Book the transfer on the booking page, not in the cart")}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-brand-900">
            {errorText("use_booking_flow", lang)}{" "}
            {t("รายการนี้จะไม่ถูกนำไปชำระเงินในตะกร้า", "This line won't be included in your cart payment.")}
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        {bookingFlow.map(({ input, item }, idx) => {
          const title = item ? loc(item.title, lang) : input.itemSlug;
          return (
            <li
              key={input.id ?? `flow-${idx}`}
              className="flex flex-col gap-2 rounded-xl bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="font-bold text-neutral-900">{title}</span>
              <div className="flex shrink-0 items-center gap-2">
                <Link
                  href={directBookingHref({ date: input.date, pax: input.pax })}
                  className="inline-flex h-9 items-center gap-1 rounded-xl bg-brand-900 px-3 text-xs font-bold text-white transition hover:bg-brand-800"
                >
                  {t("จองที่หน้าจอง", "Book on the booking page")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => removeItem(input.id ?? "")}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-stone-hairline bg-white px-3 text-xs font-bold text-neutral-700 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t("ลบ", "Remove")}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );

  const staleNotice = stale.length > 0 && (
    <div className="space-y-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950" data-testid="cart-not-bookable">
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-extrabold">{t("บางรายการยังจองออนไลน์ไม่ได้", "Some items can't be booked online yet")}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-amber-900">
            {t(
              "รายการด้านล่างจะไม่ถูกนำไปชำระเงิน ทักทีม SEATOO ทาง WhatsApp เพื่อสอบถาม หรือลบออกจากตะกร้า",
              "These won't be included in your payment. Ask the SEATOO team on WhatsApp, or remove them from your cart.",
            )}
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        {stale.map(({ input, item }, idx) => {
          const title = item ? loc(item.title, lang) : input.itemSlug;
          return (
            <li
              key={input.id ?? `stale-${idx}`}
              className="flex flex-col gap-2 rounded-xl bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <span className="font-bold text-neutral-900">{title}</span>
              <div className="flex shrink-0 items-center gap-2">
                {item && <EnquireOnWhatsApp title={title} lang={lang} size="sm" showNote={false} className="w-40" />}
                <button
                  type="button"
                  onClick={() => removeItem(input.id ?? "")}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-stone-hairline bg-white px-3 text-xs font-bold text-neutral-700 transition hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t("ลบ", "Remove")}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );

  async function handleCheckout(e: FormEvent) {
    e.preventDefault();
    if (evaluation.lines.length === 0) return;
    if (name.trim().length < 2) {
      setError(t("กรุณากรอกชื่อ–นามสกุลผู้จอง", "Please enter the lead traveller name."));
      return;
    }
    if (phone.replace(/\D/g, "").length < 8) {
      setError(t("กรุณากรอกเบอร์โทรศัพท์ที่ติดต่อได้", "Please enter a valid phone / WhatsApp number."));
      return;
    }
    setBusy(true);
    setError(null);

    try {
      const idemKey = `cart:${phone.replace(/\D/g, "")}:${evaluation.lines.map((l) => `${l.itemSlug}:${l.optionId}:${l.date}:${l.pax}`).join("|")}`;
      const createRes = await fetch("/api/v1/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idemKey },
        body: JSON.stringify({
          items: evaluation.lines.map((l) => ({
            id: l.id,
            itemSlug: l.itemSlug,
            optionId: l.optionId,
            date: l.date,
            pax: l.pax,
            whiteLabelResort: l.whiteLabelResort,
          })),
          contact: { name: name.trim(), phone: phone.trim(), email: email.trim() || undefined },
          passengers: idNumber.trim()
            ? [{ fullName: name.trim(), idNumber: idNumber.trim(), nationality }]
            : [{ fullName: name.trim(), idNumber: "", nationality }],
        }),
      });
      const createData = await createRes.json();
      if (createRes.status === 409 && createData?.error === "item_not_bookable") {
        setServerRejected(rejectedSlugs(createData));
        setError(errorText("item_not_bookable", lang));
        setBusy(false);
        return;
      }
      if (createRes.status === 409 && createData?.error === "use_booking_flow") {
        setServerBookingFlow(rejectedSlugs(createData));
        setError(errorText("use_booking_flow", lang));
        setBusy(false);
        return;
      }
      if (!createRes.ok || !createData?.order?.code) {
        setError(t("สร้างรายการไม่สำเร็จ กรุณาตรวจสอบข้อมูลอีกครั้ง", "Could not create order. Please review your details."));
        setBusy(false);
        return;
      }

      const orderCode: string = createData.order.code;

      // Remember recent order locally so guest can always reopen their Offline Trip Wallet
      try {
        const prev = JSON.parse(window.localStorage.getItem(RECENT_ORDERS_KEY) || "[]");
        const next = [orderCode, ...(Array.isArray(prev) ? prev.filter((c: string) => c !== orderCode) : [])].slice(0, 12);
        window.localStorage.setItem(RECENT_ORDERS_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }

      const payRes = await fetch(`/api/v1/orders/${encodeURIComponent(orderCode)}/pay`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ method }),
      });
      const payData = await payRes.json();

      if (!payRes.ok) {
        setError(t("ไม่สามารถเริ่มการชำระเงินได้ กรุณาลองใหม่", "Payment could not be started. Please try again."));
        setBusy(false);
        return;
      }

      if (payData.checkoutUrl) {
        clearPaidLines();
        window.location.href = payData.checkoutUrl;
        return;
      }

      if (payData.status === "successful") {
        if (payData.order) {
          try {
            window.localStorage.setItem(`seatoo_order_wallet_${orderCode}`, JSON.stringify(payData.order));
          } catch {
            /* ignore */
          }
        }
        clearPaidLines();
        toast("success", t("ชำระเงินสำเร็จ! ออก QR Wallet ครบทุกรายการแล้ว", "Payment confirmed! Your Color-Coded QR Wallet is ready."));
        router.push(`/order/${orderCode}`);
        return;
      }

      setError(payData.failureMessage || t("การชำระเงินไม่สำเร็จ", "Payment did not complete."));
    } catch {
      setError(t("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาลองใหม่อีกครั้ง", "Network error. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-neutral-500">
        {t("กำลังโหลดตะกร้าทริป...", "Loading your Trip Cart...")}
      </div>
    );
  }

  if (evaluation.lines.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        {(bookingFlowNotice || staleNotice) && (
          <div className="mb-10 space-y-4 text-left">
            {bookingFlowNotice}
            {staleNotice}
          </div>
        )}
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-linen text-brand-800">
          <ShoppingBag className="h-7 w-7" />
        </div>
        <h1 className="mt-5 text-2xl font-extrabold text-brand-900 sm:text-3xl">
          {bookingFlow.length > 0 || stale.length > 0
            ? t("ไม่มีรายการที่ชำระในตะกร้าได้", "Nothing in your cart to pay for here")
            : t("ตะกร้าทริปของคุณยังว่างอยู่", "Your Unified Trip Cart is empty")}
        </h1>
        <p className="mx-auto mt-2 max-w-md text-sm text-neutral-600">
          {t(
            "รถ+เรือ HDY → ปากบารา → หลีเป๊ะ ไป–กลับ จองที่หน้าจอง (ใส่เที่ยวบินของคุณ) · ทริปดำน้ำและที่พักสอบถามทาง WhatsApp",
            "Book the HDY → Pak Bara → Koh Lipe round trip on the booking page (with your flight) · ask on WhatsApp about sea trips and stays.",
          )}
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link
            href="/book"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-900 px-5 text-sm font-bold text-white transition hover:bg-brand-800"
          >
            {t("จองรถ+เรือ สนามบิน → เกาะ", "Book the airport → island transfer")}
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/explore"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-coral-600 px-5 text-sm font-bold text-white transition hover:bg-coral-700"
          >
            {t("สำรวจทริปดำน้ำ & ที่พัก", "Explore Diving & Stays")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
            {t("ตะกร้าทริปเดียวครบทั้งเกาะ", "UNIFIED TRIP CART · 1 CHECKOUT")}
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-brand-900 sm:text-3xl">
            {t(`แผนเดินทางของคุณ (${evaluation.lines.length} รายการ)`, `Your Island Trip (${evaluation.lines.length} items)`)}
          </h1>
        </div>
        <Link href="/explore" className="text-sm font-bold text-brand-800 hover:underline">
          + {t("เลือกเพิ่มแพ็กเกจอื่น", "Add more experiences")}
        </Link>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Day-by-Day Items + Smart Guards + Bundle Upsell */}
        <div className="space-y-5 lg:col-span-7">
          {bookingFlowNotice}
          {staleNotice}

          {/* Smart Park-Fee Deduplication Banner */}
          {evaluation.parkPassDedup.applies && (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4 text-sm text-emerald-950">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-extrabold">
                  {t(
                    `หักซ้ำค่าอุทยาน 5 วันให้อัตโนมัติ! ครอบคลุม ${evaluation.parkPassDedup.coveredItemCount} รายการ`,
                    `Smart Park-Fee Dedup Active! Covers ${evaluation.parkPassDedup.coveredItemCount} items`,
                  )}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-emerald-800">
                  {t(
                    `ค่าอุทยานแห่งชาติตะรุเตาจ่ายครั้งเดียว (${evaluation.parkPassDedup.firstDate} – ${evaluation.parkPassDedup.validUntil}) ใช้เข้าทริปดำน้ำทั้งหมดในตะกร้าได้ฟรี ประหยัดซ้ำ ${thb(evaluation.parkPassDedup.savedThaiPerPax)} (ไทย) / ${thb(evaluation.parkPassDedup.savedIntlPerPax)} (ต่างชาติ) ต่อท่าน`,
                    `Pay the Tarutao National Park fee once (${evaluation.parkPassDedup.firstDate} – ${evaluation.parkPassDedup.validUntil}) and reuse it across all trips here — saving ${thb(evaluation.parkPassDedup.savedIntlPerPax)}/intl guest (${thb(evaluation.parkPassDedup.savedThaiPerPax)}/Thai).`,
                  )}
                </p>
              </div>
            </div>
          )}

          {/* Time-Conflict Guard Banner with 1-Click Auto-Fix */}
          {evaluation.conflicts.map((c, idx) => {
            const targetLineId = c.lineIds[c.lineIds.length - 1];
            return (
              <div
                key={`${c.code}-${idx}`}
                className="flex flex-col justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
                  <div>
                    <p className="font-extrabold">{t("แจ้งเตือนเวลาเดินทางชนกัน (Time-Conflict Guard)", "Schedule Overlap Detected")}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-amber-900">{loc(c.message, lang)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => updateItemDate(targetLineId, c.suggestedDate)}
                  className="shrink-0 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-amber-700"
                >
                  {t(`เลื่อนเป็น ${c.suggestedDate} (+1 วัน)`, `Move to ${c.suggestedDate}`)}
                </button>
              </div>
            );
          })}

          {/* Chronological Cart Items */}
          <div className="space-y-3.5">
            {evaluation.lines.map((line) => {
              const style = kindStyle(line.kind, lang);
              return (
                <div
                  key={line.id}
                  className={`flex flex-col gap-4 rounded-2xl border border-stone-hairline border-l-4 ${style.border} bg-white p-4 shadow-card sm:flex-row`}
                >
                  <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-xl bg-linen sm:h-28 sm:w-32">
                    <Img src={line.image} alt={loc(line.title, lang)} className="h-full w-full" />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold ${style.badge}`}>{style.label}</span>
                        <Link href={`/item/${line.itemSlug}`} className="block text-base font-extrabold text-brand-900 hover:underline">
                          {loc(line.title, lang)}
                        </Link>
                        <p className="text-xs font-medium text-neutral-500">{loc(line.optionName, lang)}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(line.id)}
                        className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-red-50 hover:text-red-600"
                        aria-label={t("ลบรายการ", "Remove item")}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-hairline pt-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <label className="inline-flex items-center gap-1.5 rounded-lg border border-stone-hairline bg-linen px-2.5 py-1 text-xs font-bold text-neutral-800">
                          <Calendar className="h-3.5 w-3.5 text-brand-700" />
                          <input
                            type="date"
                            value={line.date}
                            min={defaultDate}
                            onChange={(e) => updateItemDate(line.id, e.target.value)}
                            className="bg-transparent text-xs font-bold outline-none"
                          />
                        </label>

                        <div className="inline-flex items-center gap-1.5 rounded-lg border border-stone-hairline bg-linen px-2 py-1 text-xs font-bold">
                          <button
                            type="button"
                            onClick={() => updateItemPax(line.id, line.pax - 1)}
                            className="flex h-5 w-5 items-center justify-center rounded bg-white text-brand-900 shadow-xs"
                            aria-label="Decrease"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-10 text-center tabular">
                            {line.pax} {line.unit === "night" ? t("คืน", "n") : t("ท่าน", "pax")}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateItemPax(line.id, line.pax + 1)}
                            className="flex h-5 w-5 items-center justify-center rounded bg-white text-brand-900 shadow-xs"
                            aria-label="Increase"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                      <div className="text-right">
                        <p className="text-base font-extrabold text-brand-900 tabular">{thb(line.lineTotalThb)}</p>
                        <p className="text-[11px] text-neutral-500 tabular">
                          {thb(line.perPersonThb)} {line.unit === "night" ? t("/ คืน", "/ night") : t("/ ท่าน", "/ pax")}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Smart Bundle Discount Upsell */}
          {bundleUpsell && evaluation.nextBundleHint && (
            <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div className="flex-1 space-y-2">
                  <p className="text-sm font-bold text-brand-900">{loc(evaluation.nextBundleHint, lang)}</p>
                  <div className="flex flex-wrap gap-2">
                    {bookingFlow.length === 0 && (
                      <Link
                        href={bookTransferHref}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-brand-900 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-brand-800"
                      >
                        {t("จองรถ+เรือ HDY ↔ หลีเป๊ะ ที่หน้าจอง", "Book the HDY ↔ Lipe transfer on the booking page")}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                    {!evaluation.pillars.includes("activity") && upsellSnorkel && (
                      <button
                        type="button"
                        onClick={() =>
                          addItem({
                            itemSlug: upsellSnorkel.slug,
                            optionId: upsellSnorkel.options[0].id,
                            date: addDays(evaluation.lines[0]?.date ?? defaultDate, 1),
                            pax: evaluation.lines[0]?.pax ?? 2,
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-xl bg-[#0D7377] px-3 py-1.5 text-xs font-bold text-white transition hover:opacity-90"
                      >
                        + {t("เพิ่มดำน้ำ 4 เกาะโซนใน (วันถัดไป)", "Add 4-Island Snorkel (Next Day)")}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right: Single Checkout Form (Contact + Payment + Order Summary) */}
        <aside className="lg:col-span-5">
          <form
            onSubmit={handleCheckout}
            className="space-y-5 rounded-3xl border border-stone-hairline bg-white p-6 shadow-card lg:sticky lg:top-24"
          >
            <h2 className="text-lg font-extrabold text-brand-900">
              {t("กรอกชื่อครั้งเดียว · ชำระเงินครั้งเดียว", "1 Checkout for Your Whole Trip")}
            </h2>

            {/* Price Breakdown (points are earned only — redemption is off, GL-3) */}
            <div className="space-y-2 rounded-2xl bg-linen p-4 text-sm">
              <div className="flex justify-between text-neutral-600">
                <span>{t(`ยอดรวม (${evaluation.lines.length} รายการ)`, `Subtotal (${evaluation.lines.length} items)`)}</span>
                <span className="font-bold text-neutral-900 tabular">{money(evaluation.subtotalThb)}</span>
              </div>
              {evaluation.bundleDiscountThb > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span className="inline-flex items-center gap-1 font-bold">
                    <Sparkles className="h-3.5 w-3.5" />
                    {t(
                      `ส่วนลด Trip Bundle (-${Math.round(evaluation.bundleDiscountRate * 100)}% เฉพาะที่พัก/ทริป)`,
                      `Trip Bundle Discount (-${Math.round(evaluation.bundleDiscountRate * 100)}% on stays & sea trips)`,
                    )}
                  </span>
                  <span className="font-extrabold tabular">-{money(evaluation.bundleDiscountThb)}</span>
                </div>
              )}
              <div className="flex items-baseline justify-between border-t border-stone-hairline pt-2.5">
                <span className="font-bold text-brand-900">{t("ยอดชำระสุทธิ", "Total due")}</span>
                <div className="text-right">
                  <span className="text-2xl font-extrabold text-brand-900 tabular">{money(payableThb)}</span>
                  {currency !== "THB" && (
                    <p className="text-[11px] font-semibold text-neutral-500 tabular">
                      {t(`เรียกเก็บจริงเป็นเงินบาท ${thb(payableThb)}`, `Charged in THB: ${thb(payableThb)}`)}
                    </p>
                  )}
                </div>
              </div>
              <p className="flex items-center justify-between pt-1 text-[11px] font-bold text-brand-700">
                <span>{t("คะแนนที่จะได้รับจากทริปนี้", "SEATOO Points earned")}</span>
                <span>+{pointsToEarn.toLocaleString()} pts</span>
              </p>
            </div>

            {/* Guest Contact */}
            <div className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-xs font-bold text-neutral-700">
                  {t("ชื่อ–นามสกุล ผู้เดินทางหลัก *", "Lead guest full name *")}
                </span>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t("เช่น ณัฐพล ทะเลงาม", "e.g. Alex Chen")}
                  className="h-11 w-full rounded-xl border border-stone-hairline bg-linen px-3.5 text-sm font-medium text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-700">{t("เบอร์โทร / WhatsApp *", "Phone / WhatsApp *")}</span>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0812345678"
                    className="h-11 w-full rounded-xl border border-stone-hairline bg-linen px-3.5 text-sm font-medium text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block text-xs font-bold text-neutral-700">{t("อีเมลรับ QR Wallet", "Email for QR Wallet")}</span>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-11 w-full rounded-xl border border-stone-hairline bg-linen px-3.5 text-sm font-medium text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
                  />
                </label>
              </div>
              <div className="grid items-end gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="mb-1 block truncate text-xs font-semibold text-neutral-500">
                    {t("พาสปอร์ต / บัตร ปชช. (ประกัน)", "Passport / ID (Insurance)")}
                  </span>
                  <input
                    type="text"
                    value={idNumber}
                    onChange={(e) => setIdNumber(e.target.value)}
                    placeholder={t("ไม่บังคับ (กรอกทีหลังได้)", "Optional")}
                    className="h-10 w-full rounded-xl border border-stone-hairline bg-linen px-3 text-xs font-medium text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
                  />
                </label>
                <label className="block">
                  <span className="mb-1 block truncate text-xs font-semibold text-neutral-500">
                    {t("สัญชาติ (สิทธิ์ค่าอุทยาน)", "Nationality (Park pass)")}
                  </span>
                  <select
                    value={nationality}
                    onChange={(e) => setNationality(e.target.value === "TH" ? "TH" : "INTL")}
                    className="h-10 w-full rounded-xl border border-stone-hairline bg-linen px-3 text-xs font-bold text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
                  >
                    <option value="TH">{t("ไทย (ค่าอุทยาน ฿40)", "Thai (Park fee ฿40)")}</option>
                    <option value="INTL">{t("ต่างชาติ (ค่าอุทยาน ฿200)", "International (Park fee ฿200)")}</option>
                  </select>
                </label>
              </div>
            </div>

            {/* Payment Method (PromptPay / Apple Pay & Google Pay / Card) */}
            <div className="space-y-2">
              <p className="text-xs font-bold text-neutral-700">{t("วิธีชำระเงิน", "Payment method")}</p>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setMethod("promptpay")}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-[11px] font-bold transition ${
                    method === "promptpay"
                      ? "border-brand-900 bg-brand-50 text-brand-900 ring-1 ring-brand-900"
                      : "border-stone-hairline bg-white text-neutral-600 hover:border-brand-300"
                  }`}
                >
                  <QrCode className="h-4 w-4" />
                  PromptPay
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("express")}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-[11px] font-bold transition ${
                    method === "express"
                      ? "border-brand-900 bg-brand-50 text-brand-900 ring-1 ring-brand-900"
                      : "border-stone-hairline bg-white text-neutral-600 hover:border-brand-300"
                  }`}
                >
                  <Smartphone className="h-4 w-4" />
                  Apple / G Pay
                </button>
                <button
                  type="button"
                  onClick={() => setMethod("card")}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2.5 text-[11px] font-bold transition ${
                    method === "card"
                      ? "border-brand-900 bg-brand-50 text-brand-900 ring-1 ring-brand-900"
                      : "border-stone-hairline bg-white text-neutral-600 hover:border-brand-300"
                  }`}
                >
                  <CreditCard className="h-4 w-4" />
                  {t("บัตรเครดิต", "Card")}
                </button>
              </div>
            </div>

            {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">{error}</p>}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-coral-600 px-5 text-sm font-extrabold text-white shadow-sm transition hover:bg-coral-700 disabled:opacity-60"
            >
              {busy
                ? t("กำลังยืนยันและออก QR Wallet...", "Confirming & issuing QR Wallet...")
                : t(`ชำระเงิน ${money(payableThb)} และออก QR ทันที`, `Pay ${money(payableThb)} & Issue QR Wallet`)}
              {!busy && <ArrowRight className="h-4 w-4" />}
            </button>

            <div className="space-y-1.5 border-t border-stone-hairline pt-3 text-[11px] text-neutral-500">
              <p className="flex items-start gap-1.5">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                <span>
                  {t(
                    "ปลดล็อกจุดนัดพบ + Tomorrow's Briefing + QR Wallet แยกสีใช้งานออฟไลน์ทันทีหลังชำระเงิน",
                    "Instantly unlocks exact meeting points, Tomorrow's Briefing & Color-Coded Offline QR Wallet.",
                  )}
                </span>
              </p>
            </div>
          </form>
        </aside>
      </div>
    </div>
  );
}
