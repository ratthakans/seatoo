import { notFound } from "next/navigation";
import { findExperience, findPartner } from "@seatoo/domain/catalog";
import { loc } from "@seatoo/domain/format";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { ExperienceDetail } from "@/components/website/experience-detail";
import { Img } from "@/components/shared/ui";

export default async function ExperiencePage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const exp = findExperience(slug);
  if (!exp) notFound();

  const { lang } = await getT();
  const captain = findPartner(exp.captainId);

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 space-y-8">
        <div className="overflow-hidden rounded-3xl bg-slate-100 aspect-[16/8] sm:aspect-[21/9]">
          <Img src={exp.image} alt={loc(exp.title, lang)} className="h-full w-full" />
        </div>
        <ExperienceDetail exp={exp} captain={captain} />
      </div>
    </SiteShell>
  );
}
