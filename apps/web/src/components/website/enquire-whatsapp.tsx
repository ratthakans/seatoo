import { MessageCircle } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import type { Lang } from "@seatoo/domain/types";
import { whatsappEnquiryUrl } from "./catalog-display";

/**
 * GL-2: what a guest gets instead of "add to cart" / "book" on an item that is not bookable yet.
 * No hooks — works in server and client components.
 */
export function EnquireOnWhatsApp({
  title,
  lang,
  size = "md",
  showNote = true,
  className = "",
}: {
  title: string;
  lang: Lang;
  size?: "sm" | "md";
  showNote?: boolean;
  className?: string;
}) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  return (
    <div className={`space-y-1.5 ${className}`} data-enquire-only>
      <a
        href={whatsappEnquiryUrl(title, lang)}
        target="_blank"
        rel="noopener noreferrer"
        data-testid="enquire-whatsapp"
        className={
          size === "sm"
            ? "inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-bold text-white transition hover:bg-emerald-700"
            : "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700"
        }
      >
        <MessageCircle className={size === "sm" ? "h-3.5 w-3.5" : "h-4 w-4"} />
        {label("action.ask_whatsapp", lang)}
      </a>
      {showNote && (
        <p className="text-center text-[11px] font-semibold text-neutral-500">{t("เปิดจองออนไลน์เร็วๆ นี้", "Online booking opens soon")}</p>
      )}
    </div>
  );
}
