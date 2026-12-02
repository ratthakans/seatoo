import { notFound } from "next/navigation";
import { findExperience } from "@seatoo/domain/catalog";
import { readDb } from "@seatoo/server/db";
import { SiteShell } from "@/components/shared/shell";
import { SplitClient } from "@/components/booking/split-client";

export const dynamic = "force-dynamic";

export default async function SplitPage(props: { params: Promise<{ id: string }> }) {
  const { id } = await props.params;
  const split = readDb().splits.find((s) => s.id === id.toUpperCase());
  if (!split) notFound();
  const experience = findExperience(split.experienceSlug);

  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6 sm:py-10">
        <SplitClient initialSplit={split} experience={experience} />
      </div>
    </SiteShell>
  );
}
