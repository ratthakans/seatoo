import Link from "next/link";
import { ArrowRight, ChevronDown, Clock } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { loc, thb } from "@seatoo/domain/format";
import { listCatalog, type CatalogItem } from "@seatoo/domain/marketplace";
import type { RouteId } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";
import { Img } from "@/components/shared/ui";
import { canBook, priceOnRequest } from "./catalog-display";
import { EnquireOnWhatsApp } from "./enquire-whatsapp";
import { catalogPhoto } from "./island-status";
import { bookHref } from "./islands";

/** W-5: how many on-request trips the island page shows before "See all trips". */
export const TRIPS_SHOWN = 3;

/** Bookable items first, then at most `shown` on-request trips; the rest go behind "See all trips". */
export function splitTrips(items: CatalogItem[], shown = TRIPS_SHOWN) {
  const bookable = items.filter(canBook);
  const onRequest = items.filter((i) => !canBook(i));
  return { bookable, first: onRequest.slice(0, shown), more: onRequest.slice(shown) };
}

/**
 * W-2 / W-5: what an island page lists — the guest view of the catalog (`listCatalog`, R-24: unsigned items have no
 * price). Compact rows: bookable items link to /book; the rest are "Ask on WhatsApp". Server component.
 * The extra trips sit in a native `<details>` so the toggle works without JavaScript.
 */
export function IslandTrips({ route, lang }: { route: RouteId; lang: Lang }) {
  const t = (th: string, en: string) => (lang === "en" ? en : th);
  const items = listCatalog({ route });
  if (items.length === 0) return null;
  const { bookable, first, more } = splitTrips(items);

  const row = (item: CatalogItem) => {
    const photo = catalogPhoto(item, item.image);
    const title = loc(item.title, lang);
    return (
      <li
        key={item.slug}
        data-catalog-card={item.slug}
        className="flex min-w-0 flex-col gap-4 rounded-2xl border border-stone-hairline bg-white p-4 sm:flex-row sm:items-center"
      >
        <Link href={`/item/${item.slug}`} className="group flex min-w-0 flex-1 items-start gap-4">
          <div className="h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-800">
            {photo && <Img src={photo} alt="" className="h-full w-full" />}
          </div>
          <div className="min-w-0">
            <h3 className="line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-brand-700">{title}</h3>
            <p className="mt-1 inline-flex items-center gap-1 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" aria-hidden />
              {loc(item.duration, lang)}
            </p>
            {priceOnRequest(item) ? (
              <p data-price-on-request className="mt-1 text-xs font-semibold text-slate-600">
                {t("ถามราคาทาง WhatsApp", "Price on WhatsApp")}
              </p>
            ) : (
              <p className="mt-1 text-sm font-bold text-brand-800 tabular">
                {canBook(item) ? "" : `${t("ราคาอ้างอิง", "Reference price")} `}
                {thb(item.priceFrom)}
              </p>
            )}
          </div>
        </Link>
        <div className="sm:w-40 sm:shrink-0">
          {canBook(item) ? (
            <Link
              href={bookHref(route)}
              data-testid="island-trip-book"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-brand-800 text-sm font-semibold text-brand-800 transition hover:bg-brand-50"
            >
              {label("action.book_now", lang)}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <EnquireOnWhatsApp title={title} lang={lang} size="sm" showNote={false} />
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-4">
      <ul className="space-y-4">
        {bookable.map(row)}
        {first.map(row)}
      </ul>
      {first.length > 0 && (
        <p className="text-sm text-slate-600">
          {t("รายการอื่นยังจองออนไลน์ไม่ได้ ถามรายละเอียดทาง WhatsApp", "The others can't be booked online yet. Ask us on WhatsApp.")}
        </p>
      )}
      {more.length > 0 && (
        <details data-testid="island-trips-more" className="group">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-sm font-semibold text-brand-800 hover:underline [&::-webkit-details-marker]:hidden">
            {t(`ดูทริปทั้งหมด (${items.length})`, `See all trips (${items.length})`)}
            <ChevronDown className="h-4 w-4 transition group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="mt-4 space-y-4">{more.map(row)}</ul>
        </details>
      )}
    </div>
  );
}
