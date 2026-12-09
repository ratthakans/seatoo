import { Info } from "lucide-react";
import { loc, thb } from "@seatoo/domain/format";
import type { CatalogItem, PricingUnit } from "@seatoo/domain/marketplace";
import type { Lang } from "@seatoo/domain/types";
import { priceOnRequest } from "./catalog-display";
import { EnquireOnWhatsApp } from "./enquire-whatsapp";

function perUnit(unit: PricingUnit, lang: Lang): string {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  if (unit === "boat") return t("/ ลำ", "/ boat");
  if (unit === "group") return t("/ กลุ่ม", "/ group");
  if (unit === "night") return t("/ คืน", "/ night");
  return t("/ ท่าน", "/ person");
}

/**
 * GL-2: the side card on `/item/[slug]` for an item guests can't pay for yet: "Ask on WhatsApp".
 * No date picker, no cart, no checkout. R-24: `priceOnRequest` items (no signed partner) show no price
 * and no options — only the WhatsApp question.
 */
export function ItemEnquireCard({ item, lang }: { item: CatalogItem; lang: Lang }) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const title = loc(item.title, lang);
  const onRequest = priceOnRequest(item);
  return (
    <div className="rounded-3xl border border-stone-hairline bg-white p-6 shadow-card" data-testid="item-enquire-card">
      {onRequest ? (
        <div className="border-b border-stone-hairline pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{t("ราคา", "Price")}</p>
          <p className="mt-0.5 text-xl font-extrabold text-brand-900">{t("สอบถามทาง WhatsApp", "Ask on WhatsApp")}</p>
        </div>
      ) : (
        <div className="border-b border-stone-hairline pb-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">{t("ราคาอ้างอิง เริ่มต้น", "Reference price from")}</p>
          <p className="mt-0.5 text-3xl font-extrabold text-brand-900 tabular">
            {thb(item.priceFrom)} <span className="text-sm font-medium text-neutral-500">{perUnit(item.unit, lang)}</span>
          </p>
        </div>
      )}

      {!onRequest && item.options.length > 0 && (
        <ul className="mt-4 space-y-2">
          {item.options.map((opt) => (
            <li key={opt.id} className="flex items-start justify-between gap-3 rounded-2xl border border-stone-hairline bg-linen/60 p-3">
              <div className="min-w-0">
                <p className="text-sm font-bold text-neutral-900">{loc(opt.name, lang)}</p>
                <p className="text-xs text-neutral-500">{loc(opt.description, lang)}</p>
              </div>
              <p className="shrink-0 text-right text-sm font-extrabold text-brand-900 tabular">
                {thb(opt.priceThb)} <span className="block text-[11px] font-medium text-neutral-500">{perUnit(opt.unit, lang)}</span>
              </p>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 flex items-start gap-2 rounded-2xl bg-brand-50/70 p-3 text-xs leading-relaxed text-brand-900">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        <span>
          {t(
            "รายการนี้ยังจองและชำระเงินออนไลน์ไม่ได้ ทักทีม SEATOO ทาง WhatsApp เพื่อสอบถามวันว่างและราคา",
            "This can't be booked or paid online yet. Message the SEATOO team on WhatsApp to check dates and the price.",
          )}
        </span>
      </div>

      <EnquireOnWhatsApp title={title} lang={lang} className="mt-4" />
    </div>
  );
}
