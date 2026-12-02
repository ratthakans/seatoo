import { notFound } from "next/navigation";
import { findStay } from "@seatoo/domain/catalog";
import { loc } from "@seatoo/domain/format";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { ResortExpress } from "@/components/client/resort-express";
import { Img } from "@/components/shared/ui";

export default async function ResortGuestPage(props: { params: Promise<{ resort: string }> }) {
  const { resort: slug } = await props.params;
  const stay = findStay(slug);
  if (!stay) notFound();

  const { lang, t } = await getT();

  return (
    <SiteShell>
      <section className="relative h-56 overflow-hidden bg-brand-900 sm:h-64">
        <Img src={stay.image} alt={stay.name} className="h-full w-full opacity-75" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-900/90 via-brand-900/50 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 mx-auto max-w-3xl px-4 pb-6 sm:px-6 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider text-brand-200">
            {t("บริการรับส่งสำหรับแขกที่พัก", "Guest transfer service")} · {loc(stay.beach, lang)}
          </p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">{stay.name}</h1>
        </div>
      </section>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <ResortExpress stay={stay} />
      </div>
    </SiteShell>
  );
}
