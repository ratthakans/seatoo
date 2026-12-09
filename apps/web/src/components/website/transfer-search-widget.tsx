"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, ArrowRight, Calendar, CheckCircle2, Clock, Minus, Plus, ShieldCheck, ShoppingBag, Users } from "lucide-react";
import { addDays } from "@seatoo/domain/clock";
import { loc, thb } from "@seatoo/domain/format";
import { listCatalog, perPersonPrice, type CatalogItem } from "@seatoo/domain/marketplace";
import type { Lang } from "@seatoo/domain/types";
import { useCart } from "@/components/shared/cart-provider";
import { useToast } from "@/components/shared/providers";
import { canBook } from "./catalog-display";
import { EnquireOnWhatsApp } from "./enquire-whatsapp";

type NodeId = "hdy" | "pakbara" | "lipe" | "lanta_phiphi";

const NODES: Array<{ id: NodeId; label: { th: string; en: string }; sub: { th: string; en: string } }> = [
  { id: "hdy", label: { th: "สนามบินหาดใหญ่ (HDY)", en: "Hat Yai Airport (HDY)" }, sub: { th: "Gate 4 · รถตู้ VIP", en: "Gate 4 · VIP Van" } },
  {
    id: "pakbara",
    label: { th: "ท่าเรือปากบารา (สตูล)", en: "Pak Bara Pier (Satun)" },
    sub: { th: "Counter B · Fast-Track", en: "Counter B · Fast-Track" },
  },
  {
    id: "lipe",
    label: { th: "เกาะหลีเป๊ะ (หน้าหาด)", en: "Koh Lipe (Beachfront)" },
    sub: { th: "โป๊ะลอยน้ำ + หางยาว", en: "Pontoon + Longtail" },
  },
  {
    id: "lanta_phiphi",
    label: { th: "เกาะลันตา / พีพี / ภูเก็ต", en: "Koh Lanta / Phi Phi / Phuket" },
    sub: { th: "เรือข้ามเกาะ High Season", en: "Island Hopping Ferry" },
  },
];

function matchTransfers(origin: NodeId, dest: NodeId, all: CatalogItem[]): CatalogItem[] {
  const pair = new Set<NodeId>([origin, dest]);
  if (pair.has("hdy") && pair.has("lipe")) {
    return all.filter((x) => x.slug === "hdy-lipe-roundtrip" || x.slug === "hdy-pak-bara-van" || x.slug === "pak-bara-lipe-speedboat");
  }
  if (pair.has("hdy") && pair.has("pakbara")) {
    return all.filter((x) => x.slug === "hdy-pak-bara-van" || x.slug === "hdy-lipe-roundtrip");
  }
  if (pair.has("pakbara") && pair.has("lipe")) {
    return all.filter((x) => x.slug === "pak-bara-lipe-speedboat" || x.slug === "hdy-lipe-roundtrip");
  }
  if (pair.has("lipe") && pair.has("lanta_phiphi")) {
    return all.filter((x) => x.slug === "lipe-island-hopping-ferry");
  }
  return all;
}

/**
 * SEATOO v10.1 Phase 2 — Point-to-Point Transfer Search Widget (12Go-style clarity + Arrival Guarantee).
 */
export function TransferSearchWidget({ lang, defaultDate }: { lang: Lang; defaultDate?: string }) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const { addItem } = useCart();
  const toast = useToast();

  const fallbackDate = useMemo(() => {
    if (defaultDate) return defaultDate;
    const now = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Bangkok" });
    return addDays(now, 1);
  }, [defaultDate]);

  const [origin, setOrigin] = useState<NodeId>("hdy");
  const [dest, setDest] = useState<NodeId>("lipe");
  const [tripType, setTripType] = useState<"roundtrip" | "oneway">("roundtrip");
  const [date, setDate] = useState(fallbackDate);
  const [pax, setPax] = useState(2);

  const allTransfers = useMemo(() => listCatalog({ route: "lipe", kind: "transfer" }), []);
  const matches = useMemo(() => matchTransfers(origin, dest, allTransfers), [origin, dest, allTransfers]);
  // GL-3: the bundle discount never applies to the transfer, so only mention it once a stay or sea trip can be paid for.
  const partnerBookable = useMemo(() => listCatalog({ route: "lipe" }).some((x) => x.kind !== "transfer" && canBook(x)), []);

  function swap() {
    setOrigin(dest);
    setDest(origin);
  }

  function handleQuickAdd(item: CatalogItem) {
    const preferred =
      tripType === "roundtrip"
        ? (item.options.find((o) => o.id.includes("round") || o.name.en.toLowerCase().includes("round")) ?? item.options[0])
        : (item.options.find((o) => o.id.includes("one") || !o.name.en.toLowerCase().includes("round")) ?? item.options[0]);
    if (!preferred || !canBook(item)) return;
    addItem({
      itemSlug: item.slug,
      optionId: preferred.id,
      date,
      pax,
    });
    toast("success", t("เพิ่มตั๋วเดินทางลงตะกร้าทริปแล้ว", "Added transfer to Trip Cart"), `${loc(item.title, lang)} · ${pax} ${t("ท่าน", "pax")}`);
  }

  return (
    <div className="rounded-3xl border border-stone-hairline bg-white p-5 shadow-card sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
            {t("ค้นหาตั๋วรถ–เรือ & รับส่งสนามบิน", "Point-to-Point Transfer Search")}
          </p>
          <h3 className="mt-0.5 text-lg font-extrabold text-brand-900 sm:text-xl">
            {t("เลือกต้นทาง–ปลายทาง พร้อมรับประกันตกรอบเรือ", "Pick origin & destination — backed by Arrival Guarantee")}
          </h3>
        </div>
        <div className="inline-flex rounded-full border border-stone-hairline bg-linen p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setTripType("roundtrip")}
            className={`rounded-full px-3.5 py-1.5 transition ${
              tripType === "roundtrip" ? "bg-brand-900 text-white shadow-xs" : "text-neutral-600 hover:text-brand-900"
            }`}
          >
            {t("ไป–กลับ", "Round-trip")}
          </button>
          <button
            type="button"
            onClick={() => setTripType("oneway")}
            className={`rounded-full px-3.5 py-1.5 transition ${
              tripType === "oneway" ? "bg-brand-900 text-white shadow-xs" : "text-neutral-600 hover:text-brand-900"
            }`}
          >
            {t("เที่ยวเดียว", "One-way")}
          </button>
        </div>
      </div>

      {/* Route & Date Bar */}
      <div className="grid items-end gap-3 md:grid-cols-12">
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2 md:col-span-6">
          <label className="block min-w-0">
            <span className="mb-1 block truncate text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              {t("ต้นทาง", "From")}
            </span>
            <select
              value={origin}
              onChange={(e) => {
                const next = e.target.value as NodeId;
                setOrigin(next);
                if (next === dest) setDest(next === "lipe" ? "hdy" : "lipe");
              }}
              className="h-11 w-full truncate rounded-xl border border-stone-hairline bg-linen px-3 text-sm font-bold text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
            >
              {NODES.map((n) => (
                <option key={n.id} value={n.id}>
                  {loc(n.label, lang)}
                </option>
              ))}
            </select>
          </label>
          <button
            type="button"
            onClick={swap}
            aria-label={t("สลับต้นทาง-ปลายทาง", "Swap origin and destination")}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-hairline bg-white text-brand-800 transition hover:bg-brand-50"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
          <label className="block min-w-0">
            <span className="mb-1 block truncate text-[11px] font-bold uppercase tracking-wider text-neutral-500">
              {t("ปลายทาง", "To")}
            </span>
            <select
              value={dest}
              onChange={(e) => {
                const next = e.target.value as NodeId;
                setDest(next);
                if (next === origin) setOrigin(next === "lipe" ? "hdy" : "lipe");
              }}
              className="h-11 w-full truncate rounded-xl border border-stone-hairline bg-linen px-3 text-sm font-bold text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
            >
              {NODES.map((n) => (
                <option key={n.id} value={n.id}>
                  {loc(n.label, lang)}
                </option>
              ))}
            </select>
          </label>
        </div>

        <label className="block md:col-span-3">
          <span className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
            <Calendar className="h-3.5 w-3.5 text-brand-700" />
            {t("วันเดินทาง", "Travel date")}
          </span>
          <input
            type="date"
            value={date}
            min={fallbackDate}
            onChange={(e) => setDate(e.target.value)}
            className="h-11 w-full rounded-xl border border-stone-hairline bg-linen px-3 text-sm font-bold text-neutral-900 outline-none focus:border-brand-700 focus:bg-white"
          />
        </label>

        <div className="md:col-span-3">
          <span className="mb-1 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-neutral-500">
            <Users className="h-3.5 w-3.5 text-brand-700" />
            {t("จำนวนผู้เดินทาง", "Travellers")}
          </span>
          <div className="flex h-11 items-center justify-between rounded-xl border border-stone-hairline bg-linen px-2.5">
            <button
              type="button"
              onClick={() => setPax((p) => Math.max(1, p - 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-900 shadow-xs hover:bg-brand-50"
              aria-label="Decrease travellers"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="text-sm font-extrabold text-brand-900 tabular">
              {pax} {t("ท่าน", "pax")}
            </span>
            <button
              type="button"
              onClick={() => setPax((p) => Math.min(10, p + 1))}
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-brand-900 shadow-xs hover:bg-brand-50"
              aria-label="Increase travellers"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Matching Live Transfer Options */}
      <div className="mt-5 space-y-3">
        {matches.map((item) => {
          const opt =
            tripType === "roundtrip"
              ? (item.options.find((o) => o.id.includes("round") || o.name.en.toLowerCase().includes("round")) ?? item.options[0])
              : (item.options.find((o) => o.id.includes("one") || !o.name.en.toLowerCase().includes("round")) ?? item.options[0]);
          const calc = opt ? perPersonPrice(opt, pax) : { totalThb: item.priceFrom * pax, perPersonThb: item.priceFrom, boatsNeeded: 1 };
          return (
            <div
              key={item.slug}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-stone-hairline bg-linen/60 p-4 transition hover:border-brand-300 hover:bg-white sm:flex-row sm:items-center"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-brand-900 px-2 py-0.5 text-[11px] font-bold text-white">
                    {item.routeLabel ? loc(item.routeLabel, lang) : loc(item.duration, lang)}
                  </span>
                  {item.arrivalGuarantee && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {t("รับประกันตกรอบเรือ", "Arrival Guarantee")}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-neutral-500">
                    <Clock className="h-3.5 w-3.5" />
                    {loc(item.duration, lang)}
                  </span>
                </div>
                <p className="text-base font-extrabold text-brand-900">{loc(item.title, lang)}</p>
                <p className="text-xs text-neutral-600">{opt ? loc(opt.name, lang) : loc(item.subtitle, lang)}</p>
              </div>

              <div className="flex shrink-0 items-center justify-between gap-3 sm:flex-col sm:items-end">
                <div className="text-left sm:text-right">
                  {!canBook(item) && (
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                      {t("ราคาอ้างอิง", "Reference price")}
                    </p>
                  )}
                  <p className="text-xl font-extrabold text-brand-900 tabular">{thb(calc.totalThb)}</p>
                  <p className="text-[11px] font-semibold text-neutral-500 tabular">
                    {thb(calc.perPersonThb)} {t("/ ท่าน", "/ pax")} · {pax} {t("ท่าน", "pax")}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/item/${item.slug}`}
                    className="inline-flex h-10 items-center gap-1 rounded-xl border border-stone-hairline bg-white px-3 text-xs font-bold text-brand-900 transition hover:bg-brand-50"
                  >
                    {t("รายละเอียด", "Details")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                  {canBook(item) ? (
                    <button
                      type="button"
                      onClick={() => handleQuickAdd(item)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-coral-600 px-3.5 text-xs font-bold text-white shadow-xs transition hover:bg-coral-700 active:scale-[0.98]"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {t("เพิ่มลงตะกร้า", "Add to Cart")}
                    </button>
                  ) : (
                    <EnquireOnWhatsApp title={loc(item.title, lang)} lang={lang} size="sm" showNote={false} className="w-40" />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {partnerBookable ? (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          {t(
            "จองที่พักหรือทริปทะเลในตะกร้าเดียวกัน รับส่วนลด Bundle สำหรับที่พักและทริป (ไม่รวมค่ารถ–เรือ)",
            "Add a stay or sea trip to the same Trip Cart for a bundle discount on those items (not on the transfer).",
          )}
        </p>
      ) : (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-neutral-500">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
          {t(
            "จองออนไลน์ได้ตอนนี้: รถ–เรือ HDY → ปากบารา → หลีเป๊ะ ไป–กลับ · เส้นทางอื่นสอบถามทาง WhatsApp",
            "Bookable online now: HDY → Pak Bara → Koh Lipe round trip · other routes: ask on WhatsApp",
          )}
        </p>
      )}
    </div>
  );
}
