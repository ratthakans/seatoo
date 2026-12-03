import { SiteShell } from "@/components/shared/shell";
import { JournalList } from "@/components/website/journal-list";

export const metadata = { title: "Journal" };

export default function JournalPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <JournalList />
      </div>
    </SiteShell>
  );
}
