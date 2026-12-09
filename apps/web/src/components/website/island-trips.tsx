import Link from "next/link";
import { ArrowRight, Clock } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { loc, thb } from "@seatoo/domain/format";
import { listCatalog, type CatalogItem } from "@seatoo/domain/marketplace";
import type { RouteId } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";
import { Img } from "@/components/shared/ui";
import { canBook, hideOnRequestLine, priceOnRequest } from "./catalog-display";
import { EnquireOnWhatsApp } from "./enquire-whatsapp";
import { catalogPhoto } from "./island-status";
import { bookHref } from "./islands";

/**
 * W-2: what an island page lists — the guest view of the catalog (`listCatalog`, R-24: unsigned items have no
 * price). Bookable items link to /book; everything else is "Ask on WhatsApp". Server component.
 */
export function IslandTrips({ route, lang }: { route: RouteId; lang: Lang }) {
  const t = (th: string, en: string) => (lang === "en" ? en : th);
  const items = listCatalog({ route });
  const bookable = items.filter(canBook);
  const onRequest = items.filter((i) => !canBook(i));

  if (items.length === 0) return null;

  const card = (item: CatalogItem) => {
    const photo = catalogPhoto(item, item.image);
    return (
      <li
        key={item.slug}
        data-catalog-card={item.slug}
        className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-stone-hairline bg-white shadow-card"
      >
        <Link href={`/item/${item.slug}`} className="group flex flex-1 flex-col">
          <div className="relative aspect-[4/3] overflow-hidden bg-brand-800">
            {photo && (
              <Img src={photo} alt={loc(item.title, lang)} className="h-full w-full transition duration-500 group-hover:scale-105" />
            )}
          </div>
          <div className="flex flex-1 flex-col gap-2 p-4">
            <h3 className="line-clamp-2 text-base font-semibold text-slate-900 group-hover:text-brand-700">{loc(item.title, lang)}</h3>
            {!hideOnRequestLine(item, item.subtitle) && <p className="line-clamp-2 text-sm text-slate-500">{loc(item.subtitle, lang)}</p>}
            <p className="mt-auto inline-flex items-center gap-1 pt-2 text-sm text-slate-500">
              <Clock className="h-4 w-4" aria-hidden />
              {loc(item.duration, lang)}
            </p>
            {priceOnRequest(item) ? (
              <p data-price-on-request className="text-sm font-semibold text-slate-600">
                {t("สอบถามราคาทาง WhatsApp", "Ask for the price on WhatsApp")}
              </p>
            ) : (
              <p className="text-base font-bold text-brand-800 tabular">
                {canBook(item) ? t("ราคา", "Price") : t("ราคาอ้างอิง", "Reference price")} {thb(item.priceFrom)}
              </p>
            )}
          </div>
        </Link>
        <div className="border-t border-stone-hairline p-4">
          {canBook(item) ? (
            <Link
              href={bookHref(route)}
              data-testid="island-trip-book"
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-coral-500 text-sm font-semibold text-white transition hover:bg-coral-600"
            >
              {label("action.book_now", lang)}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <EnquireOnWhatsApp title={loc(item.title, lang)} lang={lang} size="sm" showNote={false} />
          )}
        </div>
      </li>
    );
  };

  return (
    <div className="space-y-12">
      {bookable.length > 0 && (
        <div>
          <h3 className="mb-4 text-base font-semibold text-slate-900">{t("จองออนไลน์ได้", "Book online")}</h3>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{bookable.map(card)}</ul>
        </div>
      )}
      {onRequest.length > 0 && (
        <div>
          <h3 className="mb-2 text-base font-semibold text-slate-900">{t("ทริปที่สอบถามก่อน", "Trips on request")}</h3>
          <p className="mb-4 text-sm text-slate-600">
            {t("ยังจองออนไลน์ไม่ได้ ถามรายละเอียดและราคาทาง WhatsApp", "Not bookable online yet — ask us for details and prices on WhatsApp.")}
          </p>
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{onRequest.map(card)}</ul>
        </div>
      )}
    </div>
  );
}
