"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Clock,
  Compass,
  Hotel,
  MapPin,
  Plane,
  Search,
  ShieldCheck,
  Ship,
  Sparkles,
  Waves,
} from "lucide-react";
import { loc } from "@seatoo/domain/format";
import { listCatalog, type CatalogItem, type CatalogKind } from "@seatoo/domain/marketplace";
import { ROUTES, type RouteId } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";
import { useCurrency } from "@/components/shared/providers";
import { Img, Rating } from "@/components/shared/ui";
import { TransferSearchWidget } from "./transfer-search-widget";

const ISLAND_PHOTOS: Record<RouteId, string> = {
  lipe: "/images/dest-koh-lipe.jpg",
  chang: "/images/dest-koh-kood.jpg",
  phangan: "/images/dest-koh-lanta.jpg",
  tao: "/images/dest-koh-tao.jpg",
  kood: "/images/dest-koh-kood.jpg",
  mak: "/images/dest-koh-kood.jpg",
  phiphi: "/images/dest-phi-phi.jpg",
  yaonoi: "/images/dest-koh-lanta.jpg",
};

const ISLAND_SEASON: Record<RouteId, { th: string; en: string }> = {
  lipe: { th: "สวย พ.ย.–เม.ย.", en: "Best Nov–Apr" },
  chang: { th: "สวย พ.ย.–พ.ค.", en: "Best Nov–May" },
  phangan: { th: "สวย มี.ค.–ก.ย.", en: "Best Mar–Sep" },
  tao: { th: "สวย มี.ค.–ก.ย.", en: "Best Mar–Sep" },
  kood: { th: "สวย พ.ย.–พ.ค.", en: "Best Nov–May" },
  mak: { th: "สวย พ.ย.–พ.ค.", en: "Best Nov–May" },
  phiphi: { th: "สวย พ.ย.–เม.ย.", en: "Best Nov–Apr" },
  yaonoi: { th: "สวย พ.ย.–เม.ย.", en: "Best Nov–Apr" },
};

function unitLabel(unit: CatalogItem["unit"], lang: Lang): string {
  if (lang === "th") {
    if (unit === "boat") return "/ ลำ";
    if (unit === "night") return "/ คืน";
    if (unit === "group") return "/ กลุ่ม";
    return "/ ท่าน";
  }
  if (unit === "boat") return "/ boat";
  if (unit === "night") return "/ night";
  if (unit === "group") return "/ group";
  return "/ person";
}

/**
 * SEATOO v10.1 — Klook-grade Sea & Island Marketplace Explorer with Boutique Coastal Editorial styling.
 * Step 1: Island selector → Step 2: Category tabs (All / Transfers / Stays / Activities) + Search →
 * Visual Taxonomy: 3 distinct card shapes (Precision Transfer, Editorial Stay, Energetic Activity).
 */
export function MarketplaceExplorer({
  lang,
  initialRoute = "lipe",
  initialZone = "all",
  initialKind = "all",
  hideTransferWidget = false,
}: {
  lang: Lang;
  initialRoute?: RouteId;
  initialZone?: string;
  initialKind?: CatalogKind | "all";
  hideTransferWidget?: boolean;
}) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const { money } = useCurrency();
  const [selectedId, setSelectedId] = useState<RouteId>(initialRoute);
  const [kind, setKind] = useState<CatalogKind | "all">(initialKind);
  const [zone, setZone] = useState<string>(initialZone);
  const [query, setQuery] = useState("");
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneRoute, setDoneRoute] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const selected = ROUTES.find((r) => r.id === selectedId) ?? ROUTES[0];
  const activeZoneObj = selected.zones.find((z) => z.id === zone) ?? null;
  const activeZoneId = activeZoneObj ? activeZoneObj.id : "all";
  const allForIsland = listCatalog({ route: selected.id, zone: activeZoneId });
  const transfers = listCatalog({ route: selected.id, kind: "transfer", zone: activeZoneId, q: query });
  const stays = listCatalog({ route: selected.id, kind: "stay", zone: activeZoneId, q: query });
  const activities = listCatalog({ route: selected.id, kind: "activity", zone: activeZoneId, q: query });

  async function submitWaitlist(e: FormEvent) {
    e.preventDefault();
    const raw = contact.trim();
    if (!raw) {
      setError(t("กรุณากรอกอีเมลหรือเบอร์โทร / WhatsApp", "Please enter your email or phone / WhatsApp."));
      return;
    }
    setBusy(true);
    setError(null);
    const isEmail = raw.includes("@");
    try {
      const res = await fetch("/api/v1/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          route: selected.id,
          zone: activeZoneObj?.id,
          email: isEmail ? raw : undefined,
          phone: isEmail ? undefined : raw,
          lang,
          consent: true,
          source: "website_marketplace",
        }),
      });
      if (!res.ok) throw new Error("failed");
      setDoneRoute(selected.id);
      setContact("");
    } catch {
      setError(t("ส่งข้อมูลไม่สำเร็จ กรุณาลองใหม่อีกครั้ง", "Couldn't save your request. Please try again."));
    } finally {
      setBusy(false);
    }
  }

  const tabs: { id: CatalogKind | "all"; label: string; count: number; icon: typeof Compass }[] = [
    { id: "all", label: t("ทั้งหมด", "All"), count: allForIsland.length, icon: Compass },
    {
      id: "transfer",
      label: t("ตั๋วรถ–เรือ & สนามบิน", "Transfers & Tickets"),
      count: listCatalog({ route: selected.id, kind: "transfer", zone: activeZoneId }).length,
      icon: Ship,
    },
    {
      id: "activity",
      label: t("ดำน้ำ & กิจกรรมทางน้ำ", "Diving & Sea Trips"),
      count: listCatalog({ route: selected.id, kind: "activity", zone: activeZoneId }).length,
      icon: Waves,
    },
    {
      id: "stay",
      label: t("ที่พักสายทะเล", "Island Stays"),
      count: listCatalog({ route: selected.id, kind: "stay", zone: activeZoneId }).length,
      icon: Hotel,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Step 1: Island Selector */}
      <div className="space-y-4">
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
            {t("1 · เลือกเกาะที่อยากไป", "1 · CHOOSE YOUR ISLAND")}
          </p>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {ROUTES.map((route) => {
              const active = route.id === selected.id;
              const live = route.status === "live";
              return (
                <button
                  key={route.id}
                  type="button"
                  onClick={() => {
                    setSelectedId(route.id);
                    setZone("all");
                    setQuery("");
                    setError(null);
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                    active
                      ? "border-brand-800 bg-brand-800 text-white shadow-sm"
                      : "border-stone-hairline bg-white text-neutral-800 hover:border-brand-300 hover:bg-brand-50/40"
                  }`}
                >
                  <span
                    aria-hidden
                    className={`h-2 w-2 rounded-full ${live ? "bg-emerald-400" : active ? "bg-white/60" : "bg-neutral-300"}`}
                  />
                  <span>{loc(route.island, lang)}</span>
                  <span className={`text-[11px] font-medium ${active ? "text-white/80" : "text-neutral-500"}`}>
                    {live ? t("เปิดจอง", "Live") : t("เร็วๆ นี้", "Soon")}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Step 2: Zone / Beach Selector for the selected island */}
        <div className="rounded-2xl border border-stone-hairline bg-white/90 p-3.5 shadow-card">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.12em] text-brand-700">
              <MapPin className="h-3.5 w-3.5" />
              {t(`2 · เลือกโซน / หาดบน${loc(selected.island, lang)}`, `2 · CHOOSE ZONE / BEACH ON ${loc(selected.island, lang)}`)}
            </p>
            {activeZoneObj && (
              <button type="button" onClick={() => setZone("all")} className="text-xs font-semibold text-brand-700 hover:underline">
                {t("ดูทุกโซนบนเกาะ", "Show all zones")}
              </button>
            )}
          </div>
          <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
            <button
              type="button"
              onClick={() => setZone("all")}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                activeZoneId === "all"
                  ? "border-brand-800 bg-brand-50 text-brand-900"
                  : "border-stone-hairline bg-white text-neutral-600 hover:border-brand-300 hover:text-neutral-900"
              }`}
            >
              <span>{t(`ทุกโซนบน${loc(selected.island, lang)}`, `All ${loc(selected.island, lang)} zones`)}</span>
              {selected.status === "live" && (
                <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-neutral-500">
                  {listCatalog({ route: selected.id }).length}
                </span>
              )}
            </button>
            {selected.zones.map((z) => {
              const isZoneActive = activeZoneId === z.id;
              const zoneCount = selected.status === "live" ? listCatalog({ route: selected.id, zone: z.id }).length : null;
              return (
                <button
                  key={z.id}
                  type="button"
                  onClick={() => setZone(isZoneActive ? "all" : z.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition ${
                    isZoneActive
                      ? "border-brand-800 bg-brand-800 text-white shadow-sm"
                      : "border-stone-hairline bg-linen text-neutral-700 hover:border-brand-300 hover:bg-white hover:text-brand-900"
                  }`}
                >
                  <span>{loc(z.name, lang)}</span>
                  {zoneCount !== null && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        isZoneActive ? "bg-white/20 text-white" : "bg-white text-neutral-500"
                      }`}
                    >
                      {zoneCount}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          {activeZoneObj && (
            <p className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-stone-hairline pt-2.5 text-xs text-neutral-600">
              <span className="font-bold text-brand-900">{loc(activeZoneObj.name, lang)}:</span>
              <span>{loc(activeZoneObj.vibe, lang)}</span>
              {activeZoneObj.transferNote && <span className="text-brand-700">· {loc(activeZoneObj.transferNote, lang)}</span>}
            </p>
          )}
        </div>
      </div>

      {selected.status === "live" ? (
        <div className="space-y-10">
          {/* Step 3: Category Bar + Search */}
          <div className="space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
              {t("3 · เลือกหมวดบริการ", "3 · CHOOSE SERVICE CATEGORY")}
            </p>
            <div className="flex flex-col gap-3 rounded-2xl border border-stone-hairline bg-white p-3.5 shadow-card lg:flex-row lg:items-center lg:justify-between">
              <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 lg:flex-wrap lg:overflow-visible lg:pb-0">
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const active = kind === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setKind(tab.id)}
                      className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${
                        active ? "bg-brand-800 text-white shadow-sm" : "bg-linen text-neutral-700 hover:bg-brand-50 hover:text-brand-900"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{tab.label}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[11px] ${active ? "bg-white/20 text-white" : "bg-white text-neutral-500"}`}
                      >
                        {tab.count}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="relative lg:w-72">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={t("ค้นหา ดำน้ำ, เรือ, รถตู้, รีสอร์ต...", "Search diving, speedboat, van, villa...")}
                  className="h-10 w-full rounded-xl border border-stone-hairline bg-linen pl-9 pr-3 text-sm text-neutral-900 outline-none transition focus:border-brand-700 focus:bg-white"
                />
              </div>
            </div>
          </div>

          {/* Point-to-Point Transfer Search Widget when viewing Transfers tab */}
          {kind === "transfer" && !hideTransferWidget && <TransferSearchWidget lang={lang} />}

          {/* Pillar 1: Transfers & Tickets (Precision Cards) */}
          {(kind === "all" || kind === "transfer") && transfers.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
                    {t("ตั๋วรถ–เรือ & รับส่งสนามบิน", "TRANSFERS & BOAT TICKETS")}
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-neutral-900">
                    {t("เดินทางสู่เกาะหลีเป๊ะและข้ามเกาะอันดามัน", "Airport transfers, speedboats & island-hopping ferries")}
                  </h3>
                </div>
                {kind === "all" && (
                  <Link
                    href="/transfers"
                    className="hidden items-center gap-1 text-sm font-semibold text-brand-800 hover:underline sm:inline-flex"
                  >
                    {t("ค้นหาตั๋วตามเส้นทาง", "Route search")} <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
              <div className="grid gap-5 md:grid-cols-2">
                {transfers.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/item/${item.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-stone-hairline bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-pop sm:flex-row"
                  >
                    <div className="relative h-44 shrink-0 bg-brand-900 sm:h-auto sm:w-44">
                      <Img
                        src={item.image}
                        alt={loc(item.title, lang)}
                        className="h-full w-full transition duration-500 group-hover:scale-105"
                      />
                      {item.arrivalGuarantee && (
                        <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-1 text-[10px] font-bold text-white shadow-sm">
                          <ShieldCheck className="h-3 w-3" />
                          {t("รับประกันตกเรือ", "Guarantee")}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div className="space-y-1.5">
                        {item.routeLabel && (
                          <p className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-brand-800">
                            <Plane className="h-3 w-3" />
                            {loc(item.routeLabel, lang)}
                          </p>
                        )}
                        <h4 className="text-base font-bold leading-snug text-neutral-900 group-hover:text-brand-700">
                          {loc(item.title, lang)}
                        </h4>
                        <p className="line-clamp-2 text-xs leading-relaxed text-neutral-500">{loc(item.subtitle, lang)}</p>
                      </div>
                      <div className="mt-4 flex items-end justify-between border-t border-stone-hairline pt-3">
                        <div className="text-xs text-neutral-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" />
                            {loc(item.duration, lang)}
                          </span>
                        </div>
                        <div className="text-right">
                          <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">{t("เริ่มต้น", "From")}</p>
                          <p className="text-lg font-extrabold text-brand-900 tabular">
                            {money(item.priceFrom)}{" "}
                            <span className="text-xs font-medium text-neutral-500">{unitLabel(item.unit, lang)}</span>
                          </p>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Pillar 2: Sea Experiences — Diving, Snorkeling & Boats (Energetic Curated Cards) */}
          {(kind === "all" || kind === "activity") && activities.length > 0 && (
            <div className="space-y-4">
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
                    {t("แพ็กเกจดำน้ำ ล่องเรือ & กิจกรรมทางน้ำ", "DIVING, BOATS & WATER EXPERIENCES")}
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-neutral-900">
                    {t("คัดสรร 1–2 เจ้าที่ดีที่สุดต่อกิจกรรม พร้อมรับประกันสภาพอากาศ", "Vetted local captains & dive centers — with Weather Promise")}
                  </h3>
                </div>
                {kind === "all" && (
                  <button
                    type="button"
                    onClick={() => setKind("activity")}
                    className="hidden items-center gap-1 text-sm font-semibold text-brand-800 hover:underline sm:inline-flex"
                  >
                    {t("ดูกิจกรรมทั้งหมด", "All experiences")} <ArrowRight className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {activities.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/item/${item.slug}`}
                    className="group flex flex-col overflow-hidden rounded-2xl border border-stone-hairline bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-pop"
                  >
                    <div className="relative aspect-[16/10] overflow-hidden bg-brand-900">
                      <Img
                        src={item.image}
                        alt={loc(item.title, lang)}
                        className="h-full w-full transition duration-700 group-hover:scale-105"
                      />
                      <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                        <span
                          className={`rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow-sm ${
                            item.confirmation === "instant" ? "bg-emerald-600" : "bg-brand-800"
                          }`}
                        >
                          {item.confirmation === "instant" ? t("ยืนยันทันที", "Instant confirm") : t("ยืนยันใน 2 ชม.", "Confirm in 2 h")}
                        </span>
                      </div>
                      <span className="absolute bottom-3 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                        {loc(item.duration, lang)}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <Rating value={item.rating} reviews={item.reviews} className="text-xs" />
                          {item.zoneLabel && (
                            <span className="inline-flex max-w-[180px] items-center gap-1 truncate rounded-full bg-linen px-2 py-0.5 text-[10px] font-semibold text-brand-800">
                              <MapPin className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{loc(item.zoneLabel, lang)}</span>
                            </span>
                          )}
                        </div>
                        <h4 className="line-clamp-2 text-base font-bold leading-snug text-neutral-900 group-hover:text-brand-700">
                          {loc(item.title, lang)}
                        </h4>
                        <p className="line-clamp-2 text-xs leading-relaxed text-neutral-500">{loc(item.subtitle, lang)}</p>
                      </div>
                      <div className="mt-4 flex items-center justify-between border-t border-stone-hairline pt-3">
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                          <Sparkles className="h-3.5 w-3.5" />
                          {item.options.length > 1
                            ? t(`${item.options.length} แพ็กเกจ`, `${item.options.length} options`)
                            : t("ส่วนตัว", "Private")}
                        </span>
                        <p className="text-base font-extrabold text-coral-600 tabular">
                          {t("เริ่มต้น", "From")} {money(item.priceFrom)}{" "}
                          <span className="text-xs font-medium text-neutral-500">{unitLabel(item.unit, lang)}</span>
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Pillar 3: Island Stays (Editorial 4:3 Cards + Zone Sync + E2E-compatible /r/[slug] links) */}
          {(kind === "all" || kind === "stay") && stays.length > 0 && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
                    {t(`ที่พักสายทะเลบน${loc(selected.island, lang)}`, `CURATED COASTAL STAYS ON ${loc(selected.island, lang)}`)}
                  </p>
                  <h3 className="mt-1 text-xl font-bold text-neutral-900">
                    {t("พักที่ไหน เราส่งตรงถึงหน้าหาดที่นั่น", "Beachfront villas & dive resorts — direct beach landing")}
                  </h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      ["all", t("ทุกหาด", "All beaches")],
                      ["sunrise", t("หาดซันไรส์", "Sunrise Beach")],
                      ["pattaya", t("หาดพัทยา", "Pattaya Beach")],
                    ] as const
                  ).map(([key, labelText]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setZone(key)}
                      className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
                        activeZoneId === key
                          ? "border-brand-700 bg-brand-50 text-brand-800"
                          : "border-stone-hairline bg-white text-neutral-600 hover:text-neutral-900"
                      }`}
                    >
                      {labelText}
                    </button>
                  ))}
                </div>
              </div>

              <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
                {stays.map((item) => {
                  const resortSlug = item.resortSlug ?? item.slug.replace(/^stay-/, "");
                  return (
                    <li key={item.slug} className="w-[78%] shrink-0 snap-start scroll-ml-4 sm:w-auto">
                      <div className="group flex flex-col">
                        <Link href={`/r/${encodeURIComponent(resortSlug)}`} className="block" data-resort-card={resortSlug}>
                          <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-linen">
                            <Img
                              src={item.image}
                              alt={item.title.en}
                              className="h-full w-full transition duration-700 ease-out group-hover:scale-105"
                            />
                            {item.beachLabel && (
                              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 shadow-sm">
                                <MapPin className="h-3 w-3 text-brand-700" />
                                {loc(item.beachLabel, lang)}
                              </span>
                            )}
                          </div>
                          <div className="mt-3.5 space-y-1">
                            <Rating value={item.rating} reviews={item.reviews} className="text-xs" />
                            <h4 className="truncate text-base font-semibold text-neutral-900 group-hover:text-brand-700">
                              {item.title.en}
                            </h4>
                            <p className="line-clamp-1 text-xs text-neutral-500">{loc(item.summary, lang)}</p>
                            <p className="pt-0.5 text-xs font-medium text-neutral-600 tabular">
                              {t(`ที่พักเริ่ม ${money(item.priceFrom)} / คืน`, `Stay from ${money(item.priceFrom)} / night`)}
                            </p>
                            <p className="text-xs font-semibold text-coral-600 tabular">
                              {t("จองรับส่ง ฿3,400 / คน", "Transfer ฿3,400 / person")}
                            </p>
                          </div>
                        </Link>
                        <div className="mt-2 flex items-center justify-between gap-2 border-t border-stone-hairline pt-2 text-xs font-semibold">
                          <Link href={`/item/${item.slug}`} className="inline-flex items-center gap-1 text-brand-800 hover:underline">
                            {t("ดูรายละเอียดที่พัก & จอง", "Stay details & book")}
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {transfers.length === 0 && stays.length === 0 && activities.length === 0 && (
            <div className="rounded-2xl border border-stone-hairline bg-white p-10 text-center">
              <p className="text-base font-semibold text-neutral-800">{t("ไม่พบแพ็กเกจที่ตรงกับคำค้นหา", "No packages match your search")}</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setKind("all");
                  setZone("all");
                }}
                className="mt-3 text-sm font-semibold text-brand-700 hover:underline"
              >
                {t("ล้างตัวกรองทั้งหมด", "Reset all filters")}
              </button>
            </div>
          )}
        </div>
      ) : (
        /* Coming Soon Island View: Route preview + real Waitlist */
        <div className="grid overflow-hidden rounded-3xl border border-stone-hairline bg-white shadow-card lg:grid-cols-12">
          <div className="relative min-h-[240px] lg:col-span-5">
            <Img src={ISLAND_PHOTOS[selected.id]} alt={loc(selected.island, lang)} className="h-full w-full" />
            <div className="absolute inset-0 bg-gradient-to-t from-brand-900/80 via-brand-900/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-white">
              <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur-md">{loc(ISLAND_SEASON[selected.id], lang)}</span>
              <span className="rounded-full bg-amber-500/90 px-3 py-1 text-white">{t("เปิดให้บริการเร็วๆ นี้", "Coming soon")}</span>
            </div>
          </div>
          <div className="space-y-5 p-6 sm:p-8 lg:col-span-7">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">{loc(selected.province, lang)}</p>
              <h3 className="mt-1 text-2xl font-bold text-neutral-900">{loc(selected.island, lang)}</h3>
              <p className="mt-2 text-sm leading-relaxed text-neutral-600">{loc(selected.summary, lang)}</p>
            </div>
            <div className="grid gap-3 rounded-2xl border border-stone-hairline bg-linen p-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-2.5">
                <Plane className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-xs text-neutral-500">{t("สนามบินหลัก", "Usual airport")}</p>
                  <p className="font-semibold text-neutral-900">
                    {selected.airports.map((a) => `${loc(a.name, lang)} (${a.code})`).join(" / ")}
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Ship className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="text-xs text-neutral-500">{t("ท่าเรือหลัก", "Mainland pier")}</p>
                  <p className="font-semibold text-neutral-900">{loc(selected.pier, lang)}</p>
                </div>
              </div>
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                {t(`โซน / หาดหลักบน${loc(selected.island, lang)}`, `Key zones & beaches on ${loc(selected.island, lang)}`)}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {selected.zones.map((z) => {
                  const chosen = activeZoneId === z.id;
                  return (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => setZone(chosen ? "all" : z.id)}
                      className={`rounded-xl border p-3 text-left transition ${
                        chosen ? "border-brand-700 bg-brand-50/70" : "border-stone-hairline bg-white hover:border-brand-300"
                      }`}
                    >
                      <p className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                        <MapPin className="h-3.5 w-3.5 text-brand-700" />
                        {loc(z.name, lang)}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-600">{loc(z.vibe, lang)}</p>
                    </button>
                  );
                })}
              </div>
            </div>
            {doneRoute === selected.id ? (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>
                  {t(
                    `บันทึกชื่อเรียบร้อย! เราจะแจ้งคุณทันทีที่เปิดเส้นทาง${loc(selected.island, lang)}`,
                    `You're on the list! We'll notify you as soon as ${loc(selected.island, lang)} opens.`,
                  )}
                </span>
              </div>
            ) : (
              <form onSubmit={submitWaitlist} className="space-y-2.5">
                <p className="text-xs font-semibold text-neutral-700">
                  {t(
                    "แพ็กเกจรถ–เรือ ที่พัก และดำน้ำจะเปิดจองเมื่อทีมหน้างานพร้อม — ฝากอีเมลหรือเบอร์ไว้รับแจ้งเตือนก่อนใคร",
                    "Transfers, stays & diving open once our local Host and boats are verified — get notified first.",
                  )}
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder={t("อีเมล หรือ เบอร์โทร / WhatsApp", "Email or Phone / WhatsApp")}
                    className="h-11 flex-1 rounded-xl border border-stone-hairline bg-white px-3.5 text-sm text-neutral-900 outline-none focus:border-brand-700"
                  />
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-coral-600 px-5 text-sm font-semibold text-white transition hover:bg-coral-700 disabled:opacity-60"
                  >
                    <Bell className="h-4 w-4" />
                    {busy ? t("กำลังบันทึก...", "Saving...") : t("แจ้งเตือนฉันเมื่อเปิดจอง", "Notify me")}
                  </button>
                </div>
                {error && <p className="text-xs text-red-600">{error}</p>}
              </form>
            )}
            <button
              type="button"
              onClick={() => setSelectedId("lipe")}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-800 hover:underline"
            >
              {t("อยากไปเที่ยวตอนนี้? ดูแพ็กเกจเกาะหลีเป๊ะ (เปิดจองแล้ว)", "Travelling soon? Explore Koh Lipe marketplace (Live now)")}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
