import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MapPin, MessageCircle, Plane, Ship, Sun, Ticket } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { loc, thb } from "@seatoo/domain/format";
import { JOURNAL_ARTICLES } from "@seatoo/domain/journal";
import { ROUTES, routeById, type IslandRoute } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { Img, StatusBadge } from "@/components/shared/ui";
import { SECTION_Y, TYPE } from "@/components/shared/type-scale";
import { SeaWidget } from "@/components/booking/sea-widget";
import { whatsappEnquiryUrl } from "@/components/website/catalog-display";
import { hasWaitlist, lipePhoto } from "@/components/website/island-status";
import { IslandTrips } from "@/components/website/island-trips";
import { IslandWaitlist } from "@/components/website/island-waitlist";
import { airportNames, bestSeason, bookHref, durationText, islandPhoto, liveOffer, type LiveOffer } from "@/components/website/islands";
import { JsonLd } from "@/components/website/json-ld";
import { siteUrl } from "@/components/website/seo";
import { touristDestinationLd } from "@/components/website/structured-data";

/** W-2: one page template for every island in `routes.ts`. Unknown island → 404. */
export function generateStaticParams() {
  return ROUTES.map((r) => ({ island: r.id }));
}
export const dynamicParams = false;

type Props = { params: Promise<{ island: string }> };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { island } = await props.params;
  const route = routeById(island);
  if (!route) return {};
  const { lang, t } = await getT();
  const name = loc(route.island, lang);
  const title =
    route.status === "live"
      ? t(`${name} — รถ+เรือจากสนามบิน จองออนไลน์`, `${name} — airport to island, book online`)
      : t(`${name} — ไปยังไง`, `${name} — how to get there`);
  const description = `${loc(route.summary, lang)} ${t(`บินลง ${airportNames(route, lang)}`, `Fly into ${airportNames(route, lang)}`)} · ${loc(route.pier, lang)}`;
  const url = `${siteUrl()}/islands/${route.id}`;
  const photo = islandPhoto(route.id);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "website", url, title, description, ...(photo ? { images: [`${siteUrl()}${photo}`] } : {}) },
  };
}

export default async function IslandPage(props: Props) {
  const { island } = await props.params;
  const route = routeById(island);
  if (!route) notFound();
  const { lang, t } = await getT();
  const name = loc(route.island, lang);
  const photo = islandPhoto(route.id);
  const offer = liveOffer(route);
  const guides = route.id === "lipe" ? JOURNAL_ARTICLES.slice(0, 3) : [];

  return (
    <SiteShell>
      <JsonLd data={touristDestinationLd(route, siteUrl(), lang, photo)} />

      {/* 1. Island hero */}
      <section data-testid="island-hero" data-status={route.status} className="relative isolate overflow-hidden bg-brand-800 text-white">
        {photo ? (
          <>
            <Img priority src={photo} alt={name} className="absolute inset-0 -z-10 h-full w-full" />
            <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900/90 via-brand-900/50 to-brand-900/20" />
          </>
        ) : (
          <div data-no-photo className="absolute inset-0 -z-10 bg-gradient-to-br from-brand-500 to-brand-800" />
        )}
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-24 sm:px-6 sm:pt-32">
          <nav aria-label={t("ตำแหน่ง", "Breadcrumb")} className="mb-4 text-sm text-white/80">
            <Link href="/islands" className="hover:text-white hover:underline">
              {t("เกาะทั้งหมด", "All islands")}
            </Link>
            <span aria-hidden> / </span>
            <span>{name}</span>
          </nav>
          <StatusBadge status={route.status} lang={lang} className="mb-4" />
          <h1 className={TYPE.display}>{name}</h1>
          <p className="mt-2 text-sm text-white/80">
            {loc(route.province, lang)} · {t("ทะเล", "Sea")}: {regionName(route, lang)}
          </p>
          <p className={`${TYPE.body} mt-4 max-w-2xl text-white/90`}>{loc(route.summary, lang)}</p>
        </div>
      </section>

      <div className={`mx-auto grid max-w-6xl gap-12 px-4 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px] ${SECTION_Y}`}>
        <div className="min-w-0 space-y-12">
          {/* 2. How to get there */}
          <section aria-labelledby="getting-there">
            <h2 id="getting-there" className={`mb-4 ${TYPE.h2} text-slate-900`}>
              {t("ไปยังไง", "How to get there")}
            </h2>
            <ol className="space-y-4">
              <Leg
                icon={<Plane className="h-5 w-5" aria-hidden />}
                title={t(`บินลง ${airportNames(route, lang)}`, `Fly into ${airportNames(route, lang)}`)}
                note={offer ? t("คุณจองเที่ยวบินกับสายการบินเอง", "You book the flight with the airline") : undefined}
              />
              <Leg
                icon={<MapPin className="h-5 w-5" aria-hidden />}
                title={loc(route.pier, lang)}
                note={
                  offer
                    ? t(`รถจากสนามบินถึงท่าเรือ ${durationText(offer.vanMin, lang)}`, `Van to the pier ${durationText(offer.vanMin, lang)}`)
                    : undefined
                }
              />
              <Leg
                icon={<Ship className="h-5 w-5" aria-hidden />}
                title={t(`เรือไป${name}`, `Boat to ${name}`)}
                note={
                  offer ? t(`สปีดโบ๊ท ${durationText(offer.boatMin, lang)}`, `Speedboat ${durationText(offer.boatMin, lang)}`) : undefined
                }
              />
            </ol>
            {!offer && (
              <p className="mt-4 text-sm text-slate-500">
                {t("เส้นทางทั่วไป ยังไม่ได้ยืนยันเวลาเรือและผู้ให้บริการ", "The usual way there. Boat times and operators are not confirmed yet.")}
              </p>
            )}
          </section>

          {/* 4. Beaches / zones · season · park fee · sea */}
          <section aria-labelledby="zones">
            <h2 id="zones" className={`mb-4 ${TYPE.h2} text-slate-900`}>
              {t("หาดและโซน", "Beaches and areas")}
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {route.zones.map((z) => (
                <li key={z.id} className="rounded-2xl border border-stone-hairline bg-white p-4">
                  <p className="font-semibold text-slate-900">{loc(z.name, lang)}</p>
                  <p className="mt-1 text-sm text-slate-600">{loc(z.vibe, lang)}</p>
                </li>
              ))}
            </ul>
          </section>

          <section aria-labelledby="season" className="grid gap-4 sm:grid-cols-2">
            <h2 id="season" className="sr-only">
              {t("ฤดูและค่าธรรมเนียม", "Season and fees")}
            </h2>
            <div className="rounded-2xl bg-linen p-4">
              <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Sun className="h-4 w-4 text-brand-600" aria-hidden />
                {t("ช่วงทะเลดี", "Best season")}
              </p>
              <p className="mt-2 text-base font-semibold text-slate-900" data-testid="island-season">
                {bestSeason(route.region, lang)}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {t("ข้อมูลประกอบ เรือออกหรือไม่ ผู้ให้บริการเรือเป็นคนตัดสิน", "Guidance only — boat operators decide whether boats run.")}
              </p>
            </div>
            {offer && (
              <div className="rounded-2xl bg-linen p-4">
                <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Ticket className="h-4 w-4 text-brand-600" aria-hidden />
                  {t("ค่าธรรมเนียมอุทยาน", "National park fee")}
                </p>
                <p className="mt-2 text-sm text-slate-700">
                  {t(
                    `${loc(offer.parkName, lang)} ชำระเองหน้างาน: ต่างชาติ ${thb(offer.parkFeeForeignThb)} / คนไทย ${thb(offer.parkFeeThaiThb)} ต่อคน`,
                    `${loc(offer.parkName, lang)}, paid on site: foreign visitors ${thb(offer.parkFeeForeignThb)} / Thai ${thb(offer.parkFeeThaiThb)} per person`,
                  )}
                </p>
              </div>
            )}
          </section>

          {route.id === "lipe" && <SeaWidget />}

          {/* 5. Trips (only what the guest catalog view allows) */}
          {route.status === "live" && (
            <section id="trips" aria-labelledby="trips-title" className="scroll-mt-24">
              <h2 id="trips-title" className={`mb-6 ${TYPE.h2} text-slate-900`}>
                {t(`รถ–เรือและทริปบน${name}`, `Transfers and trips on ${name}`)}
              </h2>
              <IslandTrips route={route.id} lang={lang} />
            </section>
          )}

          {/* 6. Island guides */}
          {guides.length > 0 && (
            <section aria-labelledby="guides">
              <div className="mb-4 flex items-end justify-between gap-4">
                <h2 id="guides" className={`${TYPE.h2} text-slate-900`}>
                  {t("คู่มือเกาะ", "Island guides")}
                </h2>
                <Link
                  href="/journal"
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-brand-800 hover:underline"
                >
                  {t("คู่มือทั้งหมด", "All guides")}
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              <ul className="grid gap-4 sm:grid-cols-3">
                {guides.map((a) => (
                  <li key={a.slug} className="min-w-0">
                    <Link
                      href={`/journal/${a.slug}`}
                      className="group block overflow-hidden rounded-2xl border border-stone-hairline bg-white"
                    >
                      <div className="aspect-[4/3] overflow-hidden bg-brand-800">
                        <Img src={lipePhoto(a.image)} alt="" className="h-full w-full transition duration-500 group-hover:scale-105" />
                      </div>
                      <p className="line-clamp-3 p-4 text-sm font-semibold text-slate-900 group-hover:text-brand-700">
                        {loc(a.title, lang)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* 3. Booking box by status */}
        <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
          <BookingBox route={route} offer={offer} lang={lang} name={name} />
        </aside>
      </div>
    </SiteShell>
  );
}

function regionName(route: IslandRoute, lang: Lang) {
  const names = {
    andaman: { th: "อันดามัน", en: "Andaman" },
    gulf: { th: "อ่าวไทย", en: "Gulf of Thailand" },
    east: { th: "ตะวันออก", en: "Eastern Gulf" },
  } as const;
  return loc(names[route.region], lang);
}

function Leg({ icon, title, note }: { icon: React.ReactNode; title: string; note?: string }) {
  return (
    <li className="flex items-start gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">{icon}</span>
      <div className="min-w-0 pt-2">
        <p className="font-semibold text-slate-900">{title}</p>
        {note && <p className="mt-1 text-sm text-slate-600">{note}</p>}
      </div>
    </li>
  );
}

function BookingBox({ route, offer, lang, name }: { route: IslandRoute; offer: LiveOffer | null; lang: Lang; name: string }) {
  const t = (th: string, en: string) => (lang === "en" ? en : th);
  const box = "rounded-2xl border border-stone-hairline bg-white p-6 shadow-card";

  if (route.status === "live") {
    return (
      <div data-testid="island-booking-box" data-status="live" className={box}>
        <StatusBadge status="live" lang={lang} />
        {offer && (
          <>
            <p className={`mt-4 ${TYPE.h1} text-slate-900 tabular`}>{thb(offer.priceThb)}</p>
            <p className="text-sm text-slate-600">
              {t("ต่อคน ไป–กลับ รวมรถ เรือ และเรือหางยาวส่งหน้าหาด", "per person, round trip — van, boat and beach longtail")}
            </p>
            <p className="mt-4 text-sm text-slate-600">
              {t(
                `เวลาตัดรับ: เที่ยวบินที่ลงตามตารางไม่เกิน ${offer.cutoff} ทันเรือ ${offer.lastBoat}`,
                `Cutoff: flights scheduled to land by ${offer.cutoff} make the ${offer.lastBoat} boat`,
              )}
            </p>
          </>
        )}
        <Link
          href={bookHref(route.id)}
          data-testid="island-book"
          className="mt-6 inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-coral-500 text-base font-semibold text-white transition hover:bg-coral-600"
        >
          {label("action.book_now", lang)}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        <Link href="/planner" className="mt-4 block text-center text-sm font-semibold text-brand-800 hover:underline">
          {t("เช็กก่อนว่าไฟลท์ทันเรือไหม", "Check if your flight makes the boat")}
        </Link>
      </div>
    );
  }

  if (hasWaitlist(route.status)) {
    return (
      <div data-testid="island-booking-box" data-status="soon" className={box}>
        <StatusBadge status="soon" lang={lang} />
        <p className={`mt-4 ${TYPE.h2} text-slate-900`}>{t("ยังไม่เปิดจอง", "Not open for booking yet")}</p>
        <p className="mb-6 mt-2 text-sm text-slate-600">
          {t(
            `เรากำลังเตรียมเส้นทางไป${name} ลงชื่อไว้ เราแจ้งคุณเมื่อเปิดจอง`,
            `We're preparing the route to ${name}. Leave your contact and we'll tell you when it opens.`,
          )}
        </p>
        <IslandWaitlist route={route.id} islandName={name} />
        <a
          href={whatsappEnquiryUrl(name, lang)}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="island-whatsapp"
          className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-800 transition hover:bg-linen"
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          {label("action.ask_whatsapp", lang)}
        </a>
      </div>
    );
  }

  // `info`: travel information only — no booking, no waitlist, no buttons.
  return (
    <div data-testid="island-booking-box" data-status="info" className={box}>
      <StatusBadge status="info" lang={lang} />
      <p className="mt-4 text-sm text-slate-600">
        {t(
          `หน้านี้เป็นข้อมูลการเดินทางไป${name} SEATOO ไม่ได้ขายการเดินทางไปเกาะนี้`,
          `This page is travel information for ${name}. SEATOO does not sell trips to this island.`,
        )}
      </p>
    </div>
  );
}
