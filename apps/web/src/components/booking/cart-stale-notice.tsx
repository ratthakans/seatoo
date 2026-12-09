import { AlertTriangle, MessageCircle, Trash2 } from "lucide-react";
import { label, toneOf } from "@seatoo/design-tokens";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import type { CatalogItem } from "@seatoo/domain/marketplace";
import type { CartLineInput } from "@seatoo/domain/orders";
import type { Lang } from "@seatoo/domain/types";

/**
 * GL-2 / A2: lines in an old saved cart that can't be paid for any more (unsigned partner, hidden stay, unknown slug).
 * No name and no price — an unsigned partner is never named to guests — only "no longer available" and WhatsApp.
 * No hooks: renders on the server and in tests.
 */
export function CartStaleNotice({
  stale,
  lang,
  onRemove,
}: {
  stale: { input: CartLineInput; item: CatalogItem | undefined }[];
  lang: Lang;
  onRemove: (id: string) => void;
}) {
  if (stale.length === 0) return null;
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const color = toneOf("booking", "pending_payment");
  return (
    <div
      className="space-y-3 rounded-2xl border bg-white p-4 text-sm text-slate-800"
      style={{ borderColor: color }}
      data-testid="cart-not-bookable"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" style={{ color }} />
        <div>
          <p className="font-extrabold">{t("บางรายการในตะกร้าไม่มีให้จองแล้ว", "Some items in your cart are no longer available")}</p>
          <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
            {t(
              "รายการเหล่านี้จะไม่ถูกนำไปชำระเงิน ทักทีม SEATOO ทาง WhatsApp เพื่อสอบถาม หรือลบออกจากตะกร้า",
              "They won't be included in your payment. Ask us on WhatsApp, or remove them from your cart.",
            )}
          </p>
        </div>
      </div>
      <ul className="space-y-2">
        {stale.map(({ input }, idx) => (
          <li
            key={input.id ?? `stale-${idx}`}
            data-testid="cart-stale-line"
            className="flex flex-col gap-2 rounded-xl bg-linen/60 p-3 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="font-semibold text-neutral-900">
              {t("ไม่มีให้จองแล้ว · สอบถามเราทาง WhatsApp", "No longer available — ask us on WhatsApp")}
            </span>
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={SUPPORT_WHATSAPP}
                target="_blank"
                rel="noopener noreferrer"
                data-testid="enquire-whatsapp"
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-stone-hairline bg-white px-3 text-xs font-bold text-brand-800 transition hover:bg-linen"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                {label("action.ask_whatsapp", lang)}
              </a>
              <button
                type="button"
                onClick={() => onRemove(input.id ?? "")}
                className="inline-flex h-9 items-center gap-1 rounded-xl border border-stone-hairline bg-white px-3 text-xs font-bold text-neutral-700 transition hover:bg-linen"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {t("ลบ", "Remove")}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
