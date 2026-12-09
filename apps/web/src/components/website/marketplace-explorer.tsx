"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCircle2,
  ChevronDown,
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
  X,
} from "lucide-react";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { loc } from "@seatoo/domain/format";
import { listCatalog, type CatalogItem, type CatalogKind } from "@seatoo/domain/marketplace";
import { ROUTES, type RouteId } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";
import { useCurrency } from "@/components/shared/providers";
import { Img, Rating } from "@/components/shared/ui";
import { canBook, hideOnRequestLine, priceOnRequest, verifiedRating } from "./catalog-display";
import { EnquireOnWhatsApp } from "./enquire-whatsapp";
import { ISLAND_PHOTOS, catalogPhoto, groupRoutes, hasWaitlist, islandStatusLabel, islandStatusStyles } from "./island-status";
import { TransferSearchWidget } from "./transfer-search-widget";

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
 * SEATOO v10.2 — Unified Airbnb/Klook-grade Sea & Island Explorer:
 * - Single compact Picker Bar: [Island ▾] | [Zone / Beach ▾] | [Search]
 * - Slim 1-row category tabs (no stacked 3-wall filter clutter; product cards visible above the fold!)
 * - Smart Zone Ordering: choosing a specific beach/zone (e.g. Pattaya or Sunrise) immediately lifts
 *   Stays & Sea Activities in that zone to the top so guests see instant, unmistakable results.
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
  const [openMenu, setOpenMenu] = useState<"island" | "zone" | null>(null);
  const [contact, setContact] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneRoute, setDoneRoute] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!openMenu) return;
    function onPointerDown(e: MouseEvent) {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpenMenu(null);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  const selected = ROUTES.find((r) => r.id === selectedId) ?? ROUTES[0];
  const { live: liveRoutes, soon: soonRoutes, info: infoRoutes } = groupRoutes(ROUTES);
  const badge = islandStatusStyles(selected.status);
  const statusText = islandStatusLabel(selected.status, lang);
  const photo = ISLAND_PHOTOS[selected.id];
  const waitlistOpen = hasWaitlist(selected.status);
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
      label: t("ตั๋วรถ–เรือ", "Transfers"),
      count: listCatalog({ route: selected.id, kind: "transfer", zone: activeZoneId }).length,
      icon: Ship,
    },
    {
      id: "activity",
      label: t("ดำน้ำ & เรือ", "Diving & Boats"),
      count: listCatalog({ route: selected.id, kind: "activity", zone: activeZoneId }).length,
      icon: Waves,
    },
    {
      id: "stay",
      label: t("ที่พักติดหาด", "Stays"),
      count: listCatalog({ route: selected.id, kind: "stay", zone: activeZoneId }).length,
      icon: Hotel,
    },
  ];

  // R-24: unsigned stays are not in the guest catalog — a category with nothing in it gets no tab, and a
  // link to it (`?kind=stay`) falls back to "All" instead of an empty page.
  const visibleTabs = tabs.filter((tab) => tab.id === "all" || tab.count > 0);
  const view: CatalogKind | "all" = visibleTabs.some((tab) => tab.id === kind) ? kind : "all";

  // Pillar 1: Transfers & Tickets (Precision Cards)
  const transfersSection = (view === "all" || view === "transfer") && transfers.length > 0 && (
    <div key="transfers" className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
            {t("ตั๋วรถ–เรือ & รับส่งสนามบิน", "TRANSFERS & BOAT TICKETS")}
          </p>
          <h3 className="mt-1 text-xl font-bold text-neutral-900">
            {activeZoneObj
              ? t(`รถ–เรือที่เชื่อมต่อถึง${loc(activeZoneObj.name, lang)}`, `Transfers & boats serving ${loc(activeZoneObj.name, lang)}`)
              : t("เดินทางสู่เกาะหลีเป๊ะและข้ามเกาะอันดามัน", "Airport transfers, speedboats & island-hopping ferries")}
          </h3>
        </div>
        {view === "all" && (
          <Link href="/transfers" className="hidden items-center gap-1 text-sm font-semibold text-brand-800 hover:underline sm:inline-flex">
            {t("ค้นหาตั๋วตามเส้นทาง", "Route search")} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      <div className="grid gap-5 md:grid-cols-2">
        {transfers.map((item) => (
          <div
            key={item.slug}
            data-catalog-card={item.slug}
            className="flex flex-col overflow-hidden rounded-2xl border border-stone-hairline bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-pop"
          >
            <Link href={`/item/${item.slug}`} className="group flex flex-1 flex-col sm:flex-row">
              <div className="relative h-44 shrink-0 bg-brand-900 sm:h-auto sm:w-44">
                {catalogPhoto(item, item.image) && (
                  <Img
                    src={catalogPhoto(item, item.image)!}
                    alt={loc(item.title, lang)}
                    className="h-full w-full transition duration-500 group-hover:scale-105"
                  />
                )}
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
                  <h4 className="text-base font-bold leading-snug text-neutral-900 group-hover:text-brand-700">{loc(item.title, lang)}</h4>
                  {!hideOnRequestLine(item, item.subtitle) && (
                    <p className="line-clamp-2 text-xs leading-relaxed text-neutral-500">{loc(item.subtitle, lang)}</p>
                  )}
                </div>
                <div className="mt-4 flex items-end justify-between border-t border-stone-hairline pt-3">
                  <div className="text-xs text-neutral-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {loc(item.duration, lang)}
                    </span>
                  </div>
                  {priceOnRequest(item) ? (
                    // R-24: no price before the partner is signed — the WhatsApp button below asks for it.
                    <p className="text-right text-xs font-semibold text-neutral-500" data-price-on-request>
                      {t("สอบถามราคาทาง WhatsApp", "Ask for the price on WhatsApp")}
                    </p>
                  ) : (
                    <div className="text-right">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                        {canBook(item) ? t("เริ่มต้น", "From") : t("ราคาอ้างอิง", "Reference price")}
                      </p>
                      <p className="text-lg font-extrabold text-brand-900 tabular">
                        {money(item.priceFrom)} <span className="text-xs font-medium text-neutral-500">{unitLabel(item.unit, lang)}</span>
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </Link>
            {!canBook(item) && (
              <div className="border-t border-stone-hairline p-3">
                <EnquireOnWhatsApp title={loc(item.title, lang)} lang={lang} size="sm" />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );

  // Pillar 2: Sea Experiences — Diving, Snorkeling & Boats (Energetic Curated Cards)
  const activitiesSection = (view === "all" || view === "activity") && activities.length > 0 && (
    <div key="activities" className="space-y-4">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
            {t("แพ็กเกจดำน้ำ ล่องเรือ & กิจกรรมทางน้ำ", "DIVING, BOATS & WATER EXPERIENCES")}
          </p>
          <h3 className="mt-1 text-xl font-bold text-neutral-900">
            {activeZoneObj
              ? t(`ทริปดำน้ำ & ล่องเรือโซน${loc(activeZoneObj.name, lang)}`, `Diving & boat trips around ${loc(activeZoneObj.name, lang)}`)
              : t("ดำน้ำตื้นและล่องเรือ — สอบถามทาง WhatsApp ก่อนจอง", "Snorkelling & boat trips — ask us on WhatsApp first")}
          </h3>
        </div>
        {view === "all" && (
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
        {activities.map((item) => {
          const rating = verifiedRating(item);
          return (
            <div
              key={item.slug}
              data-catalog-card={item.slug}
              className="flex flex-col overflow-hidden rounded-2xl border border-stone-hairline bg-white shadow-card transition hover:-translate-y-0.5 hover:shadow-pop"
            >
              <Link href={`/item/${item.slug}`} className="group flex flex-1 flex-col">
                <div className="relative aspect-[16/10] overflow-hidden bg-brand-900">
                  {catalogPhoto(item, item.image) && (
                    <Img
                      src={catalogPhoto(item, item.image)!}
                      alt={loc(item.title, lang)}
                      className="h-full w-full transition duration-700 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    {canBook(item) ? (
                      <span
                        className={`rounded-full px-2.5 py-1 text-[10px] font-bold text-white shadow-sm ${
                          item.confirmation === "instant" ? "bg-emerald-600" : "bg-brand-800"
                        }`}
                      >
                        {item.confirmation === "instant" ? t("ยืนยันทันที", "Instant confirm") : t("ยืนยันใน 2 ชม.", "Confirm in 2 h")}
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold text-brand-900 shadow-sm">
                        {t("สอบถามก่อนจอง", "Enquire first")}
                      </span>
                    )}
                  </div>
                  <span className="absolute bottom-3 left-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-sm">
                    {loc(item.duration, lang)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      {rating && <Rating value={rating.value} reviews={rating.reviews} className="text-xs" />}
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
                    {!hideOnRequestLine(item, item.subtitle) && (
                      <p className="line-clamp-2 text-xs leading-relaxed text-neutral-500">{loc(item.subtitle, lang)}</p>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-stone-hairline pt-3">
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700">
                      <Sparkles className="h-3.5 w-3.5" />
                      {item.options.length > 1
                        ? t(`${item.options.length} แพ็กเกจ`, `${item.options.length} options`)
                        : t("ส่วนตัว", "Private")}
                    </span>
                    {priceOnRequest(item) ? (
                      <p className="text-xs font-semibold text-neutral-500" data-price-on-request>
                        {t("สอบถามราคาทาง WhatsApp", "Ask for the price on WhatsApp")}
                      </p>
                    ) : (
                      <p className="text-base font-extrabold text-coral-600 tabular">
                        {canBook(item) ? t("เริ่มต้น", "From") : t("ราคาอ้างอิง", "Ref.")} {money(item.priceFrom)}{" "}
                        <span className="text-xs font-medium text-neutral-500">{unitLabel(item.unit, lang)}</span>
                      </p>
                    )}
                  </div>
                </div>
              </Link>
              {!canBook(item) && (
                <div className="border-t border-stone-hairline p-3">
                  <EnquireOnWhatsApp title={loc(item.title, lang)} lang={lang} size="sm" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  // Pillar 3: Island Stays. R-10: no resort is a signed partner yet, so cards open the stay page (enquire on WhatsApp),
  // never `/r/<resort>`, and show no unsigned room price. The transfer price comes from CONCIERGE.
  const staysSection = (view === "all" || view === "stay") && stays.length > 0 && (
    <div key="stays" className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-700">
            {activeZoneObj
              ? t(`ที่พักติดหาด · ${loc(activeZoneObj.name, lang)}`, `COASTAL STAYS · ${loc(activeZoneObj.name, lang)}`)
              : t(`ที่พักบน${loc(selected.island, lang)}`, `STAYS ON ${loc(selected.island, lang)}`)}
          </p>
          <h3 className="mt-1 text-xl font-bold text-neutral-900">
            {activeZoneObj
              ? t(
                  `รีสอร์ตบน${loc(activeZoneObj.name, lang)} — ส่งตรงถึงหน้าหาด`,
                  `Resorts on ${loc(activeZoneObj.name, lang)} — direct beachfront drop-off`,
                )
              : t("พักที่ไหนบนเกาะ รถ–เรือของเราไปถึงหาดนั้น", "Wherever you stay, our transfer takes you to that beach")}
          </h3>
        </div>
        {view === "all" && !activeZoneObj && (
          <button
            type="button"
            onClick={() => setKind("stay")}
            className="hidden items-center gap-1 text-sm font-semibold text-brand-800 hover:underline sm:inline-flex"
          >
            {t("ดูที่พักทั้งหมด", "All stays")} <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>

      <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
        {stays.map((item) => {
          const rating = verifiedRating(item);
          return (
            <li key={item.slug} className="w-[78%] shrink-0 snap-start scroll-ml-4 sm:w-auto">
              <div className="group flex flex-col">
                <Link href={`/item/${item.slug}`} className="block" data-stay-card={item.slug}>
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-linen">
                    {/* R-10: no photo when the file is a copy of another place (not this resort). */}
                    {catalogPhoto(item, item.image) && (
                      <Img
                        src={catalogPhoto(item, item.image)!}
                        alt={item.title.en}
                        className="h-full w-full transition duration-700 ease-out group-hover:scale-105"
                      />
                    )}
                    {item.beachLabel && (
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 shadow-sm">
                        <MapPin className="h-3 w-3 text-brand-700" />
                        {loc(item.beachLabel, lang)}
                      </span>
                    )}
                  </div>
                  <div className="mt-3.5 space-y-1">
                    {rating && <Rating value={rating.value} reviews={rating.reviews} className="text-xs" />}
                    <h4 className="truncate text-base font-semibold text-neutral-900 group-hover:text-brand-700">{item.title.en}</h4>
                    <p className="line-clamp-1 text-xs text-neutral-500">{loc(item.summary, lang)}</p>
                    {canBook(item) && (
                      <p className="pt-0.5 text-xs font-medium text-neutral-600 tabular">
                        {t(`ที่พักเริ่ม ${money(item.priceFrom)} / คืน`, `Stay from ${money(item.priceFrom)} / night`)}
                      </p>
                    )}
                    <p className="text-xs font-semibold text-coral-600 tabular">
                      {t(
                        `รถ–เรือจากหาดใหญ่ ${money(CONCIERGE.pricePerPerson)} / คน`,
                        `Transfer from Hat Yai ${money(CONCIERGE.pricePerPerson)} / person`,
                      )}
                    </p>
                  </div>
                </Link>
                <div className="mt-2 flex items-center justify-between gap-2 border-t border-stone-hairline pt-2 text-xs font-semibold">
                  <Link href={`/item/${item.slug}`} className="inline-flex items-center gap-1 text-brand-800 hover:underline">
                    {canBook(item) ? t("ดูรายละเอียดที่พัก & จอง", "Stay details & book") : t("ดูรายละเอียดที่พัก", "Stay details")}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {!canBook(item) && (
                  <EnquireOnWhatsApp title={loc(item.title, lang)} lang={lang} size="sm" showNote={false} className="mt-2" />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );

  // Smart Zone Ordering: when a guest picks a specific beach/zone, surface Stays & Sea Trips on that beach FIRST!
  const orderedSections = activeZoneObj
    ? [staysSection, activitiesSection, transfersSection]
    : [transfersSection, activitiesSection, staysSection];

  return (
    <div className="space-y-6">
      {/* Unified Airbnb/Klook Smart Picker Bar: [Island ▾] | [Zone / Beach ▾] | [Search] */}
      <div ref={barRef} className="relative">
        <div className="grid divide-y divide-stone-hairline rounded-2xl border border-stone-hairline bg-white shadow-card md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)_minmax(0,1.25fr)] md:divide-x md:divide-y-0">
          {/* Slot 1: Island selector popover trigger */}
          <div className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openMenu === "island"}
              onClick={() => setOpenMenu((m) => (m === "island" ? null : "island"))}
              className={`flex h-full w-full items-center justify-between gap-2 px-4 py-3 text-left transition first:rounded-t-2xl md:first:rounded-l-2xl md:first:rounded-tr-none ${
                openMenu === "island" ? "bg-brand-50/60" : "hover:bg-linen/70"
              }`}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-500">{t("เกาะ", "Island")}</p>
                <p className="mt-0.5 flex items-center gap-2 truncate text-sm font-bold text-neutral-900">
                  <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={badge.dot} />
                  <span className="truncate">{loc(selected.island, lang)}</span>
                  <span
                    data-testid="island-status-badge"
                    data-status={selected.status}
                    className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                    style={badge.pill}
                  >
                    {statusText}
                  </span>
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-neutral-400 transition ${openMenu === "island" ? "rotate-180 text-brand-700" : ""}`}
              />
            </button>

            {openMenu === "island" && (
              <div
                role="listbox"
                aria-label={t("เลือกเกาะ", "Choose island")}
                className="absolute left-0 top-[calc(100%+8px)] z-30 w-full min-w-[300px] max-w-md rounded-2xl border border-stone-hairline bg-white p-3 shadow-pop md:w-[420px]"
              >
                <p className="px-2 pb-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-700">
                  {t("เปิดจองแล้วตอนนี้", "Live & Bookable Now")}
                </p>
                <div className="space-y-1">
                  {liveRoutes.map((route) => {
                    const active = route.id === selected.id;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(route.id);
                          setZone("all");
                          setQuery("");
                          setError(null);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-left transition ${
                          active ? "bg-brand-800 text-white" : "hover:bg-linen"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-sm font-bold">
                            <span className="h-2 w-2 rounded-full bg-emerald-400" />
                            <span>{loc(route.island, lang)}</span>
                            <span className={`text-xs font-normal ${active ? "text-white/75" : "text-neutral-500"}`}>
                              {loc(route.province, lang)}
                            </span>
                          </p>
                          <p className={`mt-0.5 truncate text-[11px] ${active ? "text-white/80" : "text-neutral-500"}`}>
                            {route.zones.map((z) => loc(z.name, lang)).join(" · ")}
                          </p>
                        </div>
                        {active && <Check className="h-4 w-4 shrink-0" />}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-3 border-t border-stone-hairline px-2 pb-1.5 pt-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
                  {t(`เปิดเร็วๆ นี้ (${soonRoutes.length} เกาะ · ลงชื่อรอได้)`, `Coming Soon (${soonRoutes.length} islands · Waitlist)`)}
                </p>
                <div className="grid grid-cols-2 gap-1">
                  {soonRoutes.map((route) => {
                    const active = route.id === selected.id;
                    return (
                      <button
                        key={route.id}
                        type="button"
                        onClick={() => {
                          setSelectedId(route.id);
                          setZone("all");
                          setQuery("");
                          setError(null);
                          setOpenMenu(null);
                        }}
                        className={`rounded-xl px-2.5 py-2 text-left transition ${active ? "bg-brand-800 text-white" : "hover:bg-linen"}`}
                      >
                        <p className="truncate text-xs font-bold">{loc(route.island, lang)}</p>
                        <p className={`truncate text-[10px] ${active ? "text-white/75" : "text-neutral-500"}`}>
                          {route.zones
                            .slice(0, 2)
                            .map((z) => loc(z.name, lang))
                            .join(" · ")}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {infoRoutes.length > 0 && (
                  <>
                    <p className="mt-3 border-t border-stone-hairline px-2 pb-1.5 pt-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-neutral-500">
                      {islandStatusLabel("info", lang)}
                    </p>
                    <div className="grid grid-cols-2 gap-1">
                      {infoRoutes.map((route) => {
                        const active = route.id === selected.id;
                        return (
                          <button
                            key={route.id}
                            type="button"
                            onClick={() => {
                              setSelectedId(route.id);
                              setZone("all");
                              setQuery("");
                              setError(null);
                              setOpenMenu(null);
                            }}
                            className={`rounded-xl px-2.5 py-2 text-left transition ${active ? "bg-brand-800 text-white" : "hover:bg-linen"}`}
                          >
                            <p className="truncate text-xs font-bold">{loc(route.island, lang)}</p>
                            <p className={`truncate text-[10px] ${active ? "text-white/75" : "text-neutral-500"}`}>
                              {loc(route.province, lang)}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Slot 2: Zone / Beach selector popover trigger */}
          <div className="relative">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={openMenu === "zone"}
              onClick={() => setOpenMenu((m) => (m === "zone" ? null : "zone"))}
              className={`flex h-full w-full items-center justify-between gap-2 px-4 py-3 text-left transition ${
                openMenu === "zone" ? "bg-brand-50/60" : "hover:bg-linen/70"
              }`}
            >
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-500">{t("โซน / หาด", "Zone / Beach")}</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-bold text-neutral-900">
                  <MapPin className={`h-3.5 w-3.5 shrink-0 ${activeZoneObj ? "text-coral-600" : "text-brand-700"}`} />
                  <span className="truncate">
                    {activeZoneObj
                      ? loc(activeZoneObj.name, lang)
                      : t(`ทุกโซนบน${loc(selected.island, lang)}`, `All ${loc(selected.island, lang)} zones`)}
                  </span>
                </p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-neutral-400 transition ${openMenu === "zone" ? "rotate-180 text-brand-700" : ""}`}
              />
            </button>

            {openMenu === "zone" && (
              <div
                role="listbox"
                aria-label={t("เลือกโซน / หาด", "Choose zone or beach")}
                className="absolute left-0 top-[calc(100%+8px)] z-30 w-full min-w-[280px] rounded-2xl border border-stone-hairline bg-white p-2 shadow-pop md:w-[360px]"
              >
                <button
                  type="button"
                  onClick={() => {
                    setZone("all");
                    setOpenMenu(null);
                  }}
                  className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                    activeZoneId === "all" ? "bg-brand-50 text-brand-900" : "hover:bg-linen"
                  }`}
                >
                  <span className="text-xs font-bold">
                    {t(`ทุกโซนบน${loc(selected.island, lang)}`, `All zones on ${loc(selected.island, lang)}`)}
                  </span>
                  {selected.status === "live" && (
                    <span className="rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-neutral-500">
                      {listCatalog({ route: selected.id }).length}
                    </span>
                  )}
                </button>
                <div className="my-1 border-t border-stone-hairline" />
                <div className="space-y-0.5">
                  {selected.zones.map((z) => {
                    const chosen = activeZoneId === z.id;
                    const zoneCount = selected.status === "live" ? listCatalog({ route: selected.id, zone: z.id }).length : null;
                    return (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => {
                          setZone(z.id);
                          setOpenMenu(null);
                        }}
                        className={`flex w-full items-start justify-between gap-2 rounded-xl px-3 py-2 text-left transition ${
                          chosen ? "bg-brand-800 text-white" : "hover:bg-linen"
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold">{loc(z.name, lang)}</p>
                          <p className={`mt-0.5 text-[11px] leading-snug ${chosen ? "text-white/80" : "text-neutral-500"}`}>
                            {loc(z.vibe, lang)}
                          </p>
                        </div>
                        {zoneCount !== null && (
                          <span
                            className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              chosen ? "bg-white/20 text-white" : "bg-linen text-neutral-600"
                            }`}
                          >
                            {zoneCount}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Slot 3: Inline Search */}
          <label className="flex cursor-text items-center gap-2.5 px-4 py-3">
            <Search className="h-4 w-4 shrink-0 text-neutral-400" />
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-neutral-500">{t("ค้นหา", "Search")}</p>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onFocus={() => setOpenMenu(null)}
                placeholder={t("ดำน้ำ, เรือ, รถตู้, รีสอร์ต...", "Diving, speedboat, van, villa...")}
                className="mt-0.5 w-full bg-transparent text-sm font-medium text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
              />
            </div>
            {query && (
              <button
                type="button"
                aria-label={t("ล้างคำค้นหา", "Clear search")}
                onClick={() => setQuery("")}
                className="rounded-full p-1 text-neutral-400 hover:bg-linen hover:text-neutral-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </label>
        </div>
      </div>

      {selected.status === "live" ? (
        <div className="space-y-8">
          {/* Slim 1-Row Category Tabs + Active Zone Pill (when filtered) */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="no-scrollbar flex gap-2 overflow-x-auto pb-0.5 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {visibleTabs.map((tab) => {
                const Icon = tab.icon;
                const active = view === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setKind(tab.id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition sm:text-sm ${
                      active
                        ? "border-brand-800 bg-brand-800 text-white shadow-sm"
                        : "border-stone-hairline bg-white text-neutral-700 hover:border-brand-300 hover:text-brand-900"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                        active ? "bg-white/20 text-white" : "bg-linen text-neutral-500"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            {activeZoneObj && (
              <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-brand-200 bg-brand-50/80 px-3 py-1 text-xs text-brand-900">
                <MapPin className="h-3.5 w-3.5 shrink-0 text-coral-600" />
                <span className="truncate font-semibold">
                  {loc(activeZoneObj.name, lang)}
                  {activeZoneObj.transferNote ? ` · ${loc(activeZoneObj.transferNote, lang)}` : ""}
                </span>
                <button
                  type="button"
                  aria-label={t("ดูทุกโซน", "Show all zones")}
                  onClick={() => setZone("all")}
                  className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white/80 text-brand-800 hover:bg-white"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>

          {/* Point-to-Point Transfer Search Widget when viewing Transfers tab */}
          {view === "transfer" && !hideTransferWidget && <TransferSearchWidget lang={lang} />}

          {/* Smart-Ordered Pillars */}
          {orderedSections}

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
        /* Not bookable: `soon` = route preview + zones + real waitlist · `info` = travel information only (L-4) */
        <div
          data-testid="island-preview"
          data-status={selected.status}
          className="grid overflow-hidden rounded-3xl border border-stone-hairline bg-white shadow-card lg:grid-cols-12"
        >
          <div className="relative min-h-[240px] bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 lg:col-span-5">
            {photo ? (
              <Img src={photo} alt={loc(selected.island, lang)} className="h-full w-full" />
            ) : (
              <div aria-hidden className="absolute inset-0 flex items-center justify-center text-white/25">
                <Compass className="h-20 w-20" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-brand-900/80 via-brand-900/20 to-transparent" />
            <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center gap-2 text-xs font-semibold text-white">
              <span className="rounded-full bg-white/20 px-3 py-1 backdrop-blur-md">{loc(ISLAND_SEASON[selected.id], lang)}</span>
              {waitlistOpen ? (
                <span className="rounded-full bg-amber-500/90 px-3 py-1 text-white">{t("เปิดให้บริการเร็วๆ นี้", "Coming soon")}</span>
              ) : (
                <span className="rounded-full bg-white/90 px-3 py-1" style={{ color: badge.pill.color }}>
                  {statusText}
                </span>
              )}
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
                {waitlistOpen
                  ? t(
                      `โซน / หาดหลักบน${loc(selected.island, lang)} (เลือกโซนที่สนใจได้)`,
                      `Key zones on ${loc(selected.island, lang)} (pick your favorite)`,
                    )
                  : t(`โซน / หาดหลักบน${loc(selected.island, lang)}`, `Key zones on ${loc(selected.island, lang)}`)}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {selected.zones.map((z) => {
                  if (!waitlistOpen) {
                    return (
                      <div key={z.id} className="rounded-xl border border-stone-hairline bg-white p-3">
                        <p className="flex items-center gap-1.5 text-xs font-bold text-neutral-900">
                          <MapPin className="h-3.5 w-3.5 text-brand-700" />
                          {loc(z.name, lang)}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-neutral-600">{loc(z.vibe, lang)}</p>
                      </div>
                    );
                  }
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
            {!waitlistOpen ? (
              <p
                data-testid="island-info-note"
                className="rounded-2xl border border-stone-hairline bg-linen p-4 text-xs leading-relaxed text-neutral-700"
              >
                {t(
                  `หน้านี้เป็นข้อมูลการเดินทางสู่${loc(selected.island, lang)}เท่านั้น — SEATOO ไม่มีบริการจองสำหรับเกาะนี้`,
                  `This page is travel information about ${loc(selected.island, lang)} only — SEATOO does not take bookings for this island.`,
                )}
              </p>
            ) : doneRoute === selected.id ? (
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
              <form onSubmit={submitWaitlist} data-testid="island-waitlist" className="space-y-2.5">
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
              onClick={() => {
                setSelectedId("lipe");
                setZone("all");
              }}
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
