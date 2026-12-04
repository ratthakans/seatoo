import type { Metadata } from "next";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { JournalList } from "@/components/website/journal-list";
import { siteUrl } from "@/components/website/seo";
import { parseSeaCategory } from "@/components/website/sea-categories";
import { SeaCategoryNav } from "@/components/website/sea-sections";

export const metadata: Metadata = {
  title: "Journal",
  description:
    "The sea, sorted: guides to Koh Lipe's islands and beaches, snorkelling and diving, kayak, SUP and longtails, food, getting there from Hat Yai and planning your trip.",
  // `?cat=` views are filters of the same page.
  alternates: { canonical: `${siteUrl()}/journal` },
  openGraph: { type: "website", title: "SEATOO Journal", url: `${siteUrl()}/journal` },
};

export default async function JournalPage(props: { searchParams: Promise<{ cat?: string | string[] }> }) {
  const { cat: raw } = await props.searchParams;
  const cat = parseSeaCategory(raw);
  const { lang, t } = await getT();
  return (
    <SiteShell>
      <SeaCategoryNav lang={lang} t={t} current={cat} />
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        {/* key: a new ?cat= from the menu resets the filter even on a client-side navigation. */}
        <JournalList key={cat} initialCat={cat} />
      </div>
    </SiteShell>
  );
}
