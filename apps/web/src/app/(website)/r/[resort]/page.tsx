import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Sparkles } from "lucide-react";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { findStay } from "@seatoo/domain/catalog";
import { loc, thb } from "@seatoo/domain/format";
import { listCatalog } from "@seatoo/domain/marketplace";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { keepWords } from "@/components/website/keep-words";
import { Img } from "@/components/shared/ui";
import { ResortBooking } from "@/components/booking/resort-booking";
import { GuaranteeNote } from "@/components/booking/guarantee-note";
import { SeaWidget } from "@/components/booking/sea-widget";
import { parsePrefill } from "@/components/booking/resort-links";

export async function generateMetadata(props: { params: Promise<{ resort: string }> }): Promise<Metadata> {
  const { resort } = await props.params;
  const stay = findStay(resort);
  return {
    // Root layout adds " · SEATOO".
    title: stay ? `Hat Yai airport → ${stay.name}` : { absolute: "SEATOO" },
    robots: { index: false },
  };
}

export default async function ResortGuestPage(props: {
  params: Promise<{ resort: string }>;
  searchParams: Promise<{ flight?: string | string[]; date?: string | string[]; pax?: string | string[] }>;
}) {
  const { resort: slug } = await props.params;
  // W-4: /planner and the home page link here with ?flight=FD3102&date=YYYY-MM-DD (W-6: and ?pax=N from the home bar).
  const prefill = parsePrefill(await props.searchParams);
  const stay = findStay(slug);
  if (!stay) notFound();

  const { lang, t } = await getT();
  // Contextual White-Label (v10.1): when entering via a partner resort link, show ONLY sea activities — never competitor hotels.
  const islandActivities = listCatalog({ route: "lipe", kind: "activity", whiteLabelResort: stay.slug }).slice(0, 3);

  return (
    <SiteShell>
      {/* D-1: the photo loads eagerly and fills the hero; the copy sets the height so there is no empty band. */}
      <section className="relative flex min-h-56 flex-col justify-end overflow-hidden bg-brand-900 sm:min-h-64">
        <Img priority src={stay.image} alt={stay.name} className="absolute inset-0 h-full w-full opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/90 via-brand-900/50 to-transparent" />
        <div className="relative mx-auto w-full max-w-2xl px-4 pb-5 pt-16 text-white sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
            {keepWords(t(`แขกของ ${stay.name}`, `For guests of ${stay.name}`), [stay.name])} · {loc(stay.beach, lang)}
          </p>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">
            {keepWords(t("สนามบินหาดใหญ่ → หน้าหาดเกาะหลีเป๊ะ", "Hat Yai airport → your beach on Koh Lipe"))}
          </h1>
          <p className="mt-1 text-sm text-brand-100">
            {keepWords(
              t(
                `รถตู้ + สปีดโบ๊ท + เรือหางยาว ไป–กลับ ${thb(CONCIERGE.pricePerPerson)} ต่อท่าน`,
                `Van + speedboat + longtail, round trip, ${thb(CONCIERGE.pricePerPerson)} per person`,
              ),
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <ResortBooking
          resortSlug={stay.slug}
          resortName={stay.name}
          initialFlight={prefill.flight}
          initialDate={prefill.date}
          initialPax={prefill.pax}
        />
        <SeaWidget />
        <GuaranteeNote />
        {/* Contextual White-Label Activities — zero competitor hotels shown */}
        <section className="space-y-3 rounded-2xl border border-stone-hairline bg-linen p-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
                <Sparkles className="h-3.5 w-3.5" />
                {t("กิจกรรมแนะนำระหว่างพักที่ " + stay.name, "SEA EXPERIENCES FROM " + stay.name)}
              </p>
              <h2 className="mt-0.5 text-base font-bold text-neutral-900">
                {t("ดำน้ำ ล่องเรือหางยาว — รับตรงหน้าหาดรีสอร์ต", "Snorkeling, diving & sunset boats — beach pickup")}
              </h2>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {islandActivities.map((act) => (
              <Link
                key={act.slug}
                href={`/item/${act.slug}`}
                className="group overflow-hidden rounded-xl border border-stone-hairline bg-white transition hover:shadow-card"
              >
                <div className="relative aspect-[16/10] bg-brand-900">
                  <Img src={act.image} alt={loc(act.title, lang)} className="h-full w-full transition duration-500 group-hover:scale-105" />
                </div>
                <div className="p-3">
                  <p className="line-clamp-2 text-xs font-bold text-neutral-900 group-hover:text-brand-700">{loc(act.title, lang)}</p>
                  <p className="mt-1 inline-flex items-center gap-0.5 text-xs font-bold text-coral-600 tabular">
                    {act.bookable ? t("เริ่ม", "From") : t("ราคาอ้างอิง", "Ref.")} {thb(act.priceFrom)}
                    <ArrowRight className="h-3 w-3" />
                  </p>
                </div>
              </Link>
            ))}
          </div>
          {islandActivities.some((act) => !act.bookable) && (
            <p className="text-[11px] font-semibold text-neutral-500">
              {t(
                "ทริปเหล่านี้ยังจองออนไลน์ไม่ได้ ดูรายละเอียดแล้วสอบถามทาง WhatsApp",
                "These trips can't be booked online yet — open one to ask us on WhatsApp.",
              )}
            </p>
          )}
        </section>
      </div>
    </SiteShell>
  );
}
