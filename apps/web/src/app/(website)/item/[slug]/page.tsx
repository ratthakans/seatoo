import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check, Clock, Info, MapPin, ShieldCheck, Star, X } from "lucide-react";
import { loc } from "@seatoo/domain/format";
import { findGuestCatalogItem, listCatalog } from "@seatoo/domain/marketplace";
import { addDays } from "@seatoo/domain/clock";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { routeById } from "@seatoo/domain/routes";
import { today } from "@seatoo/server/db";
import { listReviewsForItem, withVerifiedRatings } from "@seatoo/server/reviews";
import { seaReport } from "@seatoo/server/sea";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { Img, Rating } from "@/components/shared/ui";
import { canBook, hideOnRequestLine, shownLines, verifiedRating } from "@/components/website/catalog-display";
import { ItemDetailBookingCard } from "@/components/website/item-detail-client";
import { ItemEnquireCard } from "@/components/website/item-enquire-card";
import { catalogPhoto } from "@/components/website/island-status";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  // R-24: same guest view as the page — unsigned stays are a 404, so no title / description for them either.
  const item = findGuestCatalogItem(slug);
  if (!item) return { title: "SEATOO" };
  const { lang } = await getT();
  return {
    title: loc(item.title, lang),
    description: loc(item.summary, lang),
  };
}

export default async function CatalogItemPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  // R-24: guest view — unsigned stays → 404; other unsigned items come with `priceOnRequest` and no prices.
  const found = findGuestCatalogItem(slug);
  if (!found) notFound();
  // GL-1: stars only from SEATOO verified reviews (≥ 5) — the domain item never carries a rating.
  const [item] = await withVerifiedRatings([found]);
  const rating = verifiedRating(item);
  // R-10: only photos of this place — no borrowed copies for stays, no other island for Koh Lipe items,
  // and the Koh Lipe hero is a filler only for Koh Lipe items.
  const rawPhotos = [
    ...(item.gallery.length > 0 ? item.gallery : [item.image]),
    item.image,
    ...(item.routeId === "lipe" ? ["/images/hero-lipe.jpg"] : []),
  ];
  const photos = [...new Set(rawPhotos.map((src) => catalogPhoto(item, src)).filter((src): src is string => !!src))];
  const bookable = canBook(item);

  const { lang, t } = await getT();
  const defaultDate = addDays(today(), 1);
  const route = routeById(item.routeId);
  const [sea, guestReviews] = await Promise.all([seaReport(fetch, Date.now(), route), listReviewsForItem(item.slug)]);
  const related = listCatalog({ route: item.routeId, kind: item.kind })
    .filter((x) => x.slug !== item.slug)
    .slice(0, 3);

  const kindLabel =
    item.kind === "transfer"
      ? t("ตั๋วรถ–เรือ & สนามบิน", "Transfers & Tickets")
      : item.kind === "stay"
        ? t("ที่พักสายทะเล", "Island Stays")
        : t("ดำน้ำ & กิจกรรมทางน้ำ", "Diving & Sea Experiences");

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl overflow-x-clip px-4 py-8 sm:px-6 sm:py-12">
        {/* Breadcrumb: Explore → Island → Zone → Category → Item */}
        <div className="mb-6 flex flex-wrap items-center gap-2 text-xs font-semibold text-neutral-500">
          <Link href="/explore" className="inline-flex items-center gap-1 text-brand-800 hover:underline">
            <ArrowLeft className="h-3.5 w-3.5" />
            {t("กลับไปหน้าสำรวจ", "Back to Explore")}
          </Link>
          {route && (
            <>
              <span>/</span>
              <Link href={`/explore?route=${route.id}`} className="hover:text-brand-800 hover:underline">
                {loc(route.island, lang)}
              </Link>
            </>
          )}
          {item.zoneId && route?.zones.find((z) => z.id === item.zoneId) && (
            <>
              <span>/</span>
              <Link href={`/explore?route=${route.id}&zone=${item.zoneId}`} className="hover:text-brand-800 hover:underline">
                {loc(route.zones.find((z) => z.id === item.zoneId)!.name, lang)}
              </Link>
            </>
          )}
          <span>/</span>
          <Link href={`/explore?route=${item.routeId}&kind=${item.kind}`} className="hover:text-brand-800 hover:underline">
            {kindLabel}
          </Link>
          <span>/</span>
          <span className="truncate text-neutral-800">{loc(item.title, lang)}</span>
        </div>

        {/* Title & Badges */}
        <div className="mb-6 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {shownLines(item, item.badges).map((b, i) => (
              <span
                key={i}
                className="inline-flex items-center rounded-full border border-stone-hairline bg-linen px-3 py-1 text-xs font-semibold text-brand-800"
              >
                {loc(b, lang)}
              </span>
            ))}
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-neutral-900 sm:text-4xl">{loc(item.title, lang)}</h1>
          {!hideOnRequestLine(item, item.subtitle) && (
            <p className="max-w-3xl text-sm leading-relaxed text-neutral-600 sm:text-base">{loc(item.subtitle, lang)}</p>
          )}
          <div className="flex flex-wrap items-center gap-4 text-sm text-neutral-600">
            {rating && <Rating value={rating.value} reviews={rating.reviews} />}
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-brand-700" />
              {loc(item.duration, lang)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-4 w-4 text-brand-700" />
              {loc(item.meetingPoint, lang)}
            </span>
          </div>
        </div>

        {/* Photo Gallery */}
        <div className="mb-10 grid gap-3 sm:grid-cols-12">
          <div className="relative aspect-[16/10] overflow-hidden rounded-3xl bg-brand-900 sm:col-span-8">
            {photos[0] && <Img priority src={photos[0]} alt={loc(item.title, lang)} className="h-full w-full" />}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:col-span-4 sm:grid-cols-1">
            {photos.slice(1, 3).map((src, idx) => (
              <div key={idx} className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-linen sm:aspect-auto sm:h-full">
                <Img src={src} alt="" className="h-full w-full" />
              </div>
            ))}
          </div>
        </div>

        {/* Main 2-column content + Sticky Booking Card */}
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="min-w-0 space-y-8 lg:col-span-7">
            <section className="space-y-3">
              <h2 className="text-xl font-bold text-neutral-900">{t("ไฮไลท์ของแพ็กเกจนี้", "Highlights")}</h2>
              <p className="text-sm leading-relaxed text-neutral-700">{loc(item.summary, lang)}</p>
              <ul className="space-y-2 pt-1">
                {shownLines(item, item.highlights).map((h, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-sm text-neutral-800">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{loc(h, lang)}</span>
                  </li>
                ))}
              </ul>
            </section>

            {/* R-9: park fee is paid on site — no "5-day pass / pay once" promise (not verified). */}
            {item.usesParkPass && (
              <div className="flex items-start gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 p-4 text-sm text-brand-900">
                <Info className="mt-0.5 h-5 w-5 shrink-0 text-brand-700" />
                <div>
                  <p className="font-bold">{t("ค่าธรรมเนียมอุทยานแห่งชาติตะรุเตา", "Tarutao National Park fee")}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-brand-800">
                    {t(
                      `ไม่รวมในราคา ชำระหน้างานตามระเบียบอุทยาน (คนไทย ฿${CONCIERGE.parkFeeThaiOnSite} / ต่างชาติ ฿${CONCIERGE.parkFeeIntlOnSite})`,
                      `Not included — paid on site under park rules (Thai ฿${CONCIERGE.parkFeeThaiOnSite} / international ฿${CONCIERGE.parkFeeIntlOnSite}).`,
                    )}
                  </p>
                </div>
              </div>
            )}

            {/* Itinerary */}
            {item.itinerary.length > 0 && (
              <section className="space-y-4 border-t border-stone-hairline pt-8">
                <h2 className="text-xl font-bold text-neutral-900">{t("กำหนดการ & ขั้นตอน", "Itinerary & schedule")}</h2>
                <ol className="space-y-4">
                  {item.itinerary.map((step, idx) => (
                    <li key={idx} className="flex gap-4">
                      <span className="w-24 shrink-0 rounded-lg bg-linen px-2.5 py-1 text-center font-mono text-xs font-bold text-brand-800">
                        {step.time}
                      </span>
                      <div>
                        <p className="text-sm font-bold text-neutral-900">{loc(step.title, lang)}</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-neutral-600">{loc(step.detail, lang)}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            )}

            {/* Included / Excluded */}
            <section className="grid gap-6 border-t border-stone-hairline pt-8 sm:grid-cols-2">
              <div className="space-y-2.5">
                <h3 className="text-base font-bold text-neutral-900">{t("รวมในราคานี้", "What's included")}</h3>
                <ul className="space-y-2">
                  {shownLines(item, item.included).map((x, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-neutral-700">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{loc(x, lang)}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="space-y-2.5">
                <h3 className="text-base font-bold text-neutral-900">{t("ไม่รวมในราคานี้", "Not included")}</h3>
                <ul className="space-y-2">
                  {item.excluded.map((x, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-neutral-600">
                      <X className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                      <span>{loc(x, lang)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>

            {/* Meeting Point & Weather Promise */}
            <section className="space-y-3 rounded-2xl border border-stone-hairline bg-linen p-5">
              <div className="flex items-start gap-2.5 text-sm">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
                <div>
                  <p className="font-bold text-neutral-900">{t("จุดนัดพบ", "Meeting point")}</p>
                  <p className="text-neutral-600">{loc(item.meetingPoint, lang)}</p>
                </div>
              </div>
              {/* A2: no signed partner = no promise — the weather terms show only on items guests can book. */}
              {bookable && (
                <div className="flex items-start gap-2.5 text-sm">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <div>
                    <p className="font-bold text-neutral-900">{t("ถ้าอากาศไม่ดี", "If the weather turns")}</p>
                    <p className="text-neutral-600">{loc(item.weatherPromise, lang)}</p>
                  </div>
                </div>
              )}
            </section>

            {/* Verified Post-Trip Guest Reviews (SEATOO v10.1 Phase 4) */}
            {guestReviews.length > 0 && (
              <section className="space-y-4 border-t border-stone-hairline pt-8">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-neutral-900">
                    {t(`รีวิวจากผู้เดินทางจริง (${guestReviews.length})`, `Verified Traveller Reviews (${guestReviews.length})`)}
                  </h2>
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                    {t("จากผู้ที่ใช้ตั๋ว QR แล้ว", "From guests who used their QR pass")}
                  </span>
                </div>
                <div className="space-y-3">
                  {guestReviews.slice(0, 6).map((rev) => (
                    <div key={rev.id} className="rounded-2xl border border-stone-hairline bg-white p-4 shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-extrabold text-brand-900">{rev.authorFirstName}</p>
                        <div className="flex items-center gap-0.5">
                          {Array.from({ length: rev.rating }).map((_, idx) => (
                            <Star key={idx} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-neutral-700">{rev.comment}</p>
                      <p className="mt-2 text-[11px] font-semibold text-neutral-400">
                        {rev.createdAt.slice(0, 10)} · {t("แขก SEATOO ที่เดินทางจริง", "Verified SEATOO guest")}
                      </p>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>

          {/* Sticky Booking Sidebar */}
          <aside className="min-w-0 lg:col-span-5">
            <div className="lg:sticky lg:top-24">
              {bookable ? (
                <ItemDetailBookingCard item={item} lang={lang} defaultDate={defaultDate} sea={sea} />
              ) : (
                <ItemEnquireCard item={item} lang={lang} />
              )}
            </div>
          </aside>
        </div>

        {/* Related Packages */}
        {related.length > 0 && (
          <section className="mt-16 border-t border-stone-hairline pt-12">
            <h2 className="mb-6 text-xl font-bold text-neutral-900">{t("แพ็กเกจอื่นที่น่าสนใจ", "You may also like")}</h2>
            <div className="grid gap-6 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  href={`/item/${r.slug}`}
                  className="group overflow-hidden rounded-2xl border border-stone-hairline bg-white shadow-card transition hover:shadow-pop"
                >
                  <div className="relative aspect-[16/10] bg-linen">
                    {catalogPhoto(r, r.image) && (
                      <Img
                        src={catalogPhoto(r, r.image)!}
                        alt={loc(r.title, lang)}
                        className="h-full w-full transition duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>
                  <div className="p-4">
                    <p className="line-clamp-1 font-bold text-neutral-900 group-hover:text-brand-700">{loc(r.title, lang)}</p>
                    <p className="mt-1 line-clamp-1 text-xs text-neutral-500">{loc(r.subtitle, lang)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </SiteShell>
  );
}
