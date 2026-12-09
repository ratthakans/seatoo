import type { Metadata } from "next";
import { addDays } from "@seatoo/domain/clock";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { thb } from "@seatoo/domain/format";
import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { keepWords } from "@/components/website/keep-words";
import { Img } from "@/components/shared/ui";
import { ResortBooking } from "@/components/booking/resort-booking";
import { GuaranteeNote } from "@/components/booking/guarantee-note";
import { SeaWidget } from "@/components/booking/sea-widget";
import { parseBookIsland, parsePrefill } from "@/components/booking/resort-links";
import { BookIslandNote } from "@/components/booking/book-island-note";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t("จองรถ–เรือ หาดใหญ่ (HDY) → เกาะหลีเป๊ะ", "Book · Hat Yai (HDY) → Koh Lipe"),
    description: t(
      "จองรถตู้จาก Gate 4 สนามบินหาดใหญ่ ต่อสปีดโบ๊ทที่ท่าเรือปากบารา ถึงหน้าหาดบนเกาะหลีเป๊ะ จองพร้อมเที่ยวบินของคุณ",
      "Book the van from Hat Yai airport (HDY) Gate 4, the speedboat from Pak Bara pier, and the longtail to your beach on Koh Lipe, matched to your flight.",
    ),
  };
}

export default async function DirectBookPage(props: {
  searchParams: Promise<{
    island?: string | string[];
    flight?: string | string[];
    date?: string | string[];
    pax?: string | string[];
  }>;
}) {
  const minDate = today();
  const params = await props.searchParams;
  // W-4: `?island=` from the home hero; only a live route gets the form (missing = Koh Lipe).
  const island = parseBookIsland(params.island);
  const prefill = parsePrefill(params, minDate);
  const initialDate = prefill.date || addDays(minDate, 1);
  const { t, lang } = await getT();

  if (island.kind !== "live") {
    return (
      <SiteShell>
        <div className="mx-auto max-w-2xl space-y-6 px-4 py-10 sm:px-6 sm:py-14">
          <h1 className="text-2xl font-bold text-slate-900">{t("จองการเดินทาง", "Book your trip")}</h1>
          <BookIslandNote island={island} lang={lang} />
        </div>
      </SiteShell>
    );
  }

  return (
    <SiteShell>
      <section className="relative flex min-h-56 flex-col justify-end overflow-hidden bg-brand-900 sm:min-h-64">
        <Img priority src="/images/hero-lipe.jpg" alt={t("เกาะหลีเป๊ะ", "Koh Lipe")} className="absolute inset-0 h-full w-full opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/90 via-brand-900/50 to-transparent" />
        <div className="relative mx-auto w-full max-w-2xl px-4 pb-5 pt-16 text-white sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
            {t("จองกับ SEATOO · ทุกที่พักบนเกาะหลีเป๊ะ", "Book with SEATOO · Any stay on Koh Lipe")}
          </p>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">
            {keepWords(t("สนามบินหาดใหญ่ → หน้าหาดเกาะหลีเป๊ะ", "Hat Yai airport → your beach on Koh Lipe"))}
          </h1>
          <p className="mt-1 text-sm text-brand-100">
            {keepWords(
              t(
                `รถตู้จาก Gate 4 + สปีดโบ๊ท + หางยาวหน้าโป๊ะ ไป–กลับ ${thb(CONCIERGE.pricePerPerson)} ต่อคน`,
                `Van from Gate 4 + speedboat + pontoon longtail, round trip, ${thb(CONCIERGE.pricePerPerson)} per person`,
              ),
            )}
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-2xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        <ResortBooking initialFlight={prefill.flight} initialDate={initialDate} initialPax={prefill.pax} />
        <SeaWidget />
        <GuaranteeNote />
      </div>
    </SiteShell>
  );
}
