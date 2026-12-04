"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Fish, MapPin, MessageCircle, Sailboat, TreePalm, Utensils } from "lucide-react";
import type { GuideKind, GuideSection, PartnerListing } from "@seatoo/domain/island-guide";
import { thb } from "@seatoo/domain/format";
import type { Lang, LText } from "@seatoo/domain/types";
import { useT } from "@/components/shared/providers";

/**
 * V-5: "What to do on Koh Lipe" on the ticket (`/booking/[code]`) and `/account`.
 * Data: GET /api/v1/island-guide — 4 topics, each with our journal guides and curated partners.
 * Partners are only shown when the API lists them (none until V-1 signs real ones): no placeholders.
 * The guest books a partner directly on WhatsApp, with the SEATOO booking code prefilled.
 */
export function IslandGuide({ code }: { code: string }) {
  const { lang } = useT();
  const [sections, setSections] = useState<GuideSection[] | null>(null);

  useEffect(() => {
    let live = true;
    fetch("/api/v1/island-guide")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { sections?: GuideSection[] } | null) => {
        if (live && d?.sections) setSections(d.sections);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  // Supplementary info: while loading or if the API fails, the ticket simply doesn't show it.
  if (!sections?.length) return null;
  return <IslandGuideView sections={sections} code={code} lang={lang} />;
}

const ICONS: Record<GuideKind, typeof Fish> = { islands: TreePalm, diving: Fish, water: Sailboat, food: Utensils };

/** Pure view (no context) so it can be rendered in unit tests. */
export function IslandGuideView({ sections, code, lang }: { sections: GuideSection[]; code: string; lang: Lang }) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const l = (x: LText) => x[lang];
  return (
    <section aria-labelledby="island-guide-title" data-testid="island-guide" className="space-y-3">
      <div>
        <h2 id="island-guide-title" className="text-lg font-bold text-slate-900">
          {t("ทำอะไรดีบนเกาะ", "What to do on Koh Lipe")}
        </h2>
        <p className="mt-0.5 text-sm text-slate-500">
          {t("คู่มือจาก SEATOO Journal สำหรับวันว่างบนหลีเป๊ะ", "Guides from the SEATOO Journal for your days on the island.")}
        </p>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2">
        {sections.map((s) => {
          const Icon = ICONS[s.kind] ?? TreePalm;
          return (
            <li key={s.kind} data-testid={`island-guide-${s.kind}`} className="rounded-2xl border border-[var(--st-hairline)] bg-white p-4">
              <h3 className="flex items-center gap-2 font-semibold text-[var(--st-ink)]">
                <Icon className="h-4 w-4 text-brand-700" aria-hidden /> {l(s.title)}
              </h3>
              {s.articles.length > 0 && (
                <ul className="mt-2 space-y-1.5 text-sm">
                  {s.articles.map((a) => (
                    <li key={a.slug}>
                      <Link
                        href={`/journal/${a.slug}`}
                        className="inline-flex items-start gap-1 text-brand-800 underline-offset-2 hover:underline"
                      >
                        <span>{l(a.title)}</span>
                        <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
              {s.partners.length > 0 && (
                <ul className="mt-3 space-y-2 border-t border-slate-100 pt-3" data-testid="island-guide-partners">
                  {s.partners.map((p) => (
                    <li key={p.id}>
                      <PartnerCard partner={p} code={code} lang={lang} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PartnerCard({ partner: p, code, lang }: { partner: PartnerListing; code: string; lang: Lang }) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const wa = partnerWhatsAppUrl(p.whatsapp, code, lang);
  return (
    <div className="rounded-xl bg-[var(--st-sand)] p-3" data-testid="island-guide-partner">
      <div className="flex items-start justify-between gap-2">
        <p className="font-medium text-[var(--st-ink)]">{p.name}</p>
        {p.priceFrom != null && (
          <p className="shrink-0 text-sm font-semibold tabular text-[var(--st-ink)]">
            {t("เริ่ม", "from")} {thb(p.priceFrom)}
          </p>
        )}
      </div>
      <p className="mt-0.5 flex items-center gap-1 text-xs text-[var(--st-muted)]">
        <MapPin className="h-3 w-3" aria-hidden /> {p.area[lang]}
      </p>
      {p.summary?.[lang] && <p className="mt-1 text-sm text-slate-700">{p.summary[lang]}</p>}
      {wa && (
        <a
          href={wa}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[var(--st-sea)] px-3 py-1.5 text-xs font-semibold text-white"
        >
          <MessageCircle className="h-3.5 w-3.5" aria-hidden /> {t("จองทาง WhatsApp", "Book on WhatsApp")}
        </a>
      )}
    </div>
  );
}

/** wa.me link to the partner with the SEATOO booking code prefilled; null when there's no usable number. */
export function partnerWhatsAppUrl(number: string | undefined, code: string, lang: Lang): string | null {
  const digits = (number ?? "").replace(/\D/g, "");
  if (!digits) return null;
  const text = lang === "th" ? `สวัสดีครับ/ค่ะ อยากจองผ่าน SEATOO รหัสการจอง ${code}` : `Hi, I'd like to book via SEATOO. Booking code ${code}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text).replace(/'/g, "%27")}`;
}
