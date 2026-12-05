import Link from "next/link";
import { ArrowRight, MapPin, Plane, Sailboat, Ship, type LucideIcon } from "lucide-react";
import { CONCIERGE, CUTOFF_CONFIG, guaranteedBoats } from "@seatoo/domain/concierge";
import { loc, thb } from "@seatoo/domain/format";
import type { Lang } from "@seatoo/domain/types";
import { Img, Rating } from "@/components/shared/ui";
import { PARTNER_RESORT_CARDS } from "@/components/booking/resort-links";
import { keepWords } from "./keep-words";
import { kickerTracking, PRODUCT } from "./marketing";

/**
 * W-5: v3-style photo sections for the home page. Server components — copy is translated here with the
 * page's `t()`; resort cards read only the public fields in `PARTNER_RESORT_CARDS`.
 */

type T = (th: string, en: string) => string;

/** v3 section heading: kicker, title and an optional link on the right from `sm`. */
export function PhotoSectionHead({
  kicker,
  title,
  lead,
  link,
}: {
  kicker: string;
  title: string;
  lead?: string;
  link?: { href: string; text: string };
}) {
  return (
    <div className="mb-10 flex items-end justify-between gap-6">
      <div className="max-w-2xl">
        <p className={`font-bold uppercase text-brand-700 ${kickerTracking(kicker)}`}>{kicker}</p>
        <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">{keepWords(title)}</h2>
        {lead && <p className="mt-3 text-base leading-relaxed text-neutral-600">{keepWords(lead)}</p>}
      </div>
      {link && (
        <Link
          href={link.href}
          className="hidden shrink-0 items-center gap-1 text-sm font-semibold text-neutral-900 underline-offset-4 hover:underline sm:inline-flex"
        >
          {link.text}
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Your route: HDY → Pak Bara → Koh Lipe                               */
/* ------------------------------------------------------------------ */

interface Leg {
  icon: LucideIcon;
  place: string;
  time: string;
  body: string;
  /** No photo of Hat Yai airport in /public yet — leg 1 gets a drawn "arrivals board" instead. */
  image?: string;
  code?: string;
}

export function RouteLegs({ t }: { t: T }) {
  const vanHours = CUTOFF_CONFIG.vanMin / 60;
  const legs: Leg[] = [
    {
      icon: Plane,
      code: "HDY",
      place: t("สนามบินหาดใหญ่ · Gate 4", "Hat Yai airport · Gate 4"),
      time: t(`Auto-Dispatch → รถตู้ราว ${vanHours} ชม.`, `Auto-Dispatch → about ${vanHours} h by van`),
      body: t(
        "ระบบส่งชื่อคนขับ ทะเบียนรถ และจุดนัด Gate 4 ให้ทาง WhatsApp อัตโนมัติ ถ้าเครื่องดีเลย์ ระบบสลับคิวรถและแจ้งคุณก่อนลงจอด",
        "Driver name, van plate and Gate 4 pin sent automatically via WhatsApp. If your flight slips, we reassign your van and update you before landing.",
      ),
    },
    {
      icon: Ship,
      image: "/images/dest-koh-kood.jpg",
      place: t("ท่าเรือปากบารา · Counter B", "Pak Bara pier · Counter B"),
      time: t(`สปีดโบ๊ทรอบ ${guaranteedBoats().join(" · ")}`, `Speedboat ${guaranteedBoats().join(" · ")}`),
      body: t(
        "SEATOO Host รอต้อนรับที่ Counter B พร้อมบอร์ดดิ้งพาสและผ้าเย็นที่เตรียมไว้ล่วงหน้า คุณแค่นั่งพักรอขึ้นเรือ",
        "Our SEATOO Pier Host meets you at Counter B with boarding passes and cold towels ready. You just relax and board.",
      ),
    },
    {
      icon: Sailboat,
      image: "/images/exp-longtail.jpg",
      place: t("เกาะหลีเป๊ะ → หน้าหาดรีสอร์ต", "Koh Lipe → your resort's beach"),
      time: t(
        `100% Cashless · แจ้งรีสอร์ตล่วงหน้า ${PRODUCT.arrivalSyncMinutes} นาที`,
        `100% Cashless · Resort alerted ${PRODUCT.arrivalSyncMinutes} min out`,
      ),
      body: t(
        "รวบจ่ายค่าท่าเรือและเรือหางยาวหน้าโป๊ะ (50฿/คน) จบตั้งแต่หน้าจอง พร้อมยิง LINE Arrival Sync แจ้งฟร้อนท์รีสอร์ตอัตโนมัติ",
        "Pier fee and pontoon longtail (฿50/pax) are 100% cashless and included, with automatic LINE Arrival Sync to your resort front desk.",
      ),
    },
  ];

  return (
    <ol className="grid gap-x-8 gap-y-12 md:grid-cols-3">
      {legs.map((leg, i) => {
        const Icon = leg.icon;
        return (
          <li key={leg.place} className="relative">
            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-brand-900">
                {leg.image ? (
                  <>
                    <Img src={leg.image} alt={leg.place} className="h-full w-full" />
                    <div className="absolute inset-0 bg-gradient-to-t from-brand-900/70 via-transparent to-transparent" />
                  </>
                ) : (
                  <ArrivalsBoard code={leg.code ?? ""} />
                )}
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-900 shadow-sm">
                  <Icon className="h-3.5 w-3.5 text-brand-700" />
                  {keepWords(leg.time)}
                </span>
                <p className="absolute bottom-3 left-4 right-4 text-lg font-bold leading-snug text-white">{keepWords(leg.place)}</p>
              </div>
              {i < legs.length - 1 && <RouteArrow className="-right-[30px] top-1/2 hidden -translate-y-1/2 md:flex" />}
            </div>
            <div className="mt-3.5 flex gap-3">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-800 text-xs font-bold text-white tabular">
                {i + 1}
              </span>
              <p className="text-sm leading-relaxed text-neutral-600">{keepWords(leg.body)}</p>
            </div>
            {i < legs.length - 1 && <RouteArrow className="-bottom-[40px] left-1/2 flex -translate-x-1/2 rotate-90 md:hidden" />}
          </li>
        );
      })}
    </ol>
  );
}

/** Route connector: points down to the next card on phones, right from `md` (cards in a row). */
function RouteArrow({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`absolute z-10 h-8 w-8 items-center justify-center rounded-full border border-brand-100 bg-white text-brand-700 shadow-card ${className}`}
    >
      <ArrowRight className="h-4 w-4" />
    </span>
  );
}

/** Leg 1 visual: a flight-board tile in brand navy (no stock airport photo). */
function ArrivalsBoard({ code }: { code: string }) {
  return (
    <div className="flex h-full w-full flex-col justify-center bg-[radial-gradient(120%_90%_at_80%_10%,var(--color-brand-500)_0%,var(--color-brand-800)_55%,var(--color-brand-900)_100%)] px-6">
      <Plane className="h-10 w-10 -rotate-12 text-white/25" aria-hidden />
      <p className="mt-2 font-mono text-6xl font-bold tracking-[0.12em] text-white/90">{code}</p>
      <div aria-hidden className="mt-3 flex gap-1.5">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className="h-1.5 w-5 rounded-full bg-white/15" />
        ))}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Partner resorts — v3 stay cards, transfer price only (no rooms)     */
/* ------------------------------------------------------------------ */

export function ResortCards({ lang, t }: { lang: Lang; t: T }) {
  return (
    // Phones: a swipeable row (peek of the next card) instead of eight full-width cards; a grid from `sm`.
    <ul className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-4">
      {PARTNER_RESORT_CARDS.map((r) => (
        <li key={r.slug} className="w-[78%] shrink-0 snap-start scroll-ml-4 sm:w-auto">
          <Link href={`/r/${encodeURIComponent(r.slug)}`} className="group block" data-resort-card={r.slug}>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-linen">
              <Img src={r.image} alt={r.name} className="h-full w-full transition duration-700 ease-out group-hover:scale-105" />
              <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-800 shadow-sm">
                <MapPin className="h-3 w-3 text-brand-700" />
                {loc(r.beach, lang)}
              </span>
            </div>
            <div className="mt-3.5 space-y-1">
              <Rating value={r.rating} reviews={r.reviews} className="text-xs" />
              <h3 className="truncate text-base font-semibold text-neutral-900 group-hover:text-brand-700">{r.name}</h3>
              <p className="line-clamp-1 text-xs text-neutral-500">{loc(r.summary, lang)}</p>
              <p className="inline-flex items-center gap-1 pt-1 text-sm font-semibold text-coral-600 tabular">
                {t(`จองรับส่ง ${thb(CONCIERGE.pricePerPerson)} / คน`, `Book transfer ${thb(CONCIERGE.pricePerPerson)} / person`)}
                <ArrowRight className="h-4 w-4 transition group-hover:translate-x-0.5" />
              </p>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------ */
/* Why SEATOO — 4 feature cards                                        */
/* ------------------------------------------------------------------ */

export interface Feature {
  icon: LucideIcon;
  kicker: string;
  title: string;
  desc: string;
}

export function FeatureCards({ features }: { features: Feature[] }) {
  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {features.map((f) => {
        const Icon = f.icon;
        return (
          <div
            key={f.kicker}
            className="flex flex-col rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-card transition hover:shadow-pop"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-inset ring-brand-100">
              <Icon className="h-5 w-5" />
            </span>
            <p className="mt-5 text-[10px] font-bold tracking-[0.14em] text-brand-700">{f.kicker}</p>
            <h3 className="mt-1.5 text-lg font-bold leading-snug tracking-tight text-neutral-900">{keepWords(f.title)}</h3>
            <p className="mt-2 text-sm leading-relaxed text-neutral-600">{keepWords(f.desc)}</p>
          </div>
        );
      })}
    </div>
  );
}
