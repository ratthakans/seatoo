import { notFound } from "next/navigation";
import { findStay } from "@seatoo/domain/catalog";
import { SiteShell } from "@/components/shared/shell";
import { StayDetail } from "@/components/website/stay-detail";
import { Img } from "@/components/shared/ui";

export default async function StayPage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const stay = findStay(slug);
  if (!stay) notFound();

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 space-y-8">
        <div className="overflow-hidden rounded-3xl bg-slate-100 aspect-[16/8] sm:aspect-[21/9]">
          <Img src={stay.image} alt={stay.name} className="h-full w-full" />
        </div>
        <StayDetail stay={stay} />
      </div>
    </SiteShell>
  );
}
