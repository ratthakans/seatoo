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
import { parsePrefill } from "@/components/booking/resort-links";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Direct Booking · Hat Yai (HDY) → Koh Lipe",
  description:
    "Book SEATOO Auto-Ops Airport-to-Beach Concierge directly from Hat Yai airport (HDY) Gate 4 via Pak Bara pier to any stay on Koh Lipe.",
};

export default async function DirectBookPage(props: {
  searchParams: Promise<{ flight?: string | string[]; date?: string | string[]; pax?: string | string[] }>;
}) {
  const minDate = today();
  const prefill = parsePrefill(await props.searchParams, minDate);
  const initialDate = prefill.date || addDays(minDate, 1);
  const { t } = await getT();

  return (
    <SiteShell>
      <section className="relative flex min-h-56 flex-col justify-end overflow-hidden bg-brand-900 sm:min-h-64">
        <Img priority src="/images/hero-lipe.jpg" alt="Koh Lipe" className="absolute inset-0 h-full w-full opacity-70" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/90 via-brand-900/50 to-transparent" />
        <div className="relative mx-auto w-full max-w-2xl px-4 pb-5 pt-16 text-white sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
            {t("จองตรงกับ SEATOO · ทุกที่พักบนเกาะหลีเป๊ะ", "Direct booking · Any stay on Koh Lipe")}
          </p>
          <h1 className="mt-1 text-2xl font-bold leading-tight sm:text-3xl">
            {keepWords(t("สนามบินหาดใหญ่ → หน้าหาดเกาะหลีเป๊ะ", "Hat Yai airport → your beach on Koh Lipe"))}
          </h1>
          <p className="mt-1 text-sm text-brand-100">
            {keepWords(
              t(
                `รถตู้ Gate 4 Auto-Dispatch + สปีดโบ๊ท + หางยาว Cashless ไป–กลับ ${thb(CONCIERGE.pricePerPerson)} ต่อท่าน`,
                `Gate 4 Auto-Dispatch van + speedboat + cashless longtail, round trip, ${thb(CONCIERGE.pricePerPerson)} per person`,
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
