import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { findStay } from "@seatoo/domain/catalog";
import { loc, thb } from "@seatoo/domain/format";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { Img } from "@/components/shared/ui";
import { ResortBooking } from "@/components/booking/resort-booking";
import { GuaranteeNote } from "@/components/booking/guarantee-note";

export async function generateMetadata(props: { params: Promise<{ resort: string }> }): Promise<Metadata> {
  const { resort } = await props.params;
  const stay = findStay(resort);
  return {
    title: stay ? `Hat Yai airport → ${stay.name} · SEATOO` : "SEATOO",
    robots: { index: false },
  };
}

export default async function ResortGuestPage(props: { params: Promise<{ resort: string }> }) {
  const { resort: slug } = await props.params;
  const stay = findStay(slug);
  if (!stay) notFound();

  const { lang, t } = await getT();

  return (
    <SiteShell>
      <section className="relative h-60 overflow-hidden bg-brand-900 sm:h-64">
        <Img src={stay.image} alt={stay.name} className="h-full w-full opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/90 via-brand-900/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-2xl px-4 pb-5 text-white sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
            {t(`แขกของ ${stay.name}`, `For guests of ${stay.name}`)} · {loc(stay.beach, lang)}
          </p>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">
            {t("สนามบินหาดใหญ่ → หน้าหาดเกาะหลีเป๊ะ", "Hat Yai airport → your beach on Koh Lipe")}
          </h1>
          <p className="mt-1 text-sm text-brand-100">
            {t(
              `รถตู้ + สปีดโบ๊ท + เรือหางยาว ไป–กลับ ${thb(CONCIERGE.pricePerPerson)} ต่อท่าน`,
              `Van + speedboat + longtail, round trip, ${thb(CONCIERGE.pricePerPerson)} per person`,
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <ResortBooking resortSlug={stay.slug} resortName={stay.name} />
        <GuaranteeNote />
      </div>
    </SiteShell>
  );
}
