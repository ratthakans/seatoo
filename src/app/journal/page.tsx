import { SiteShell } from "@/components/shell";
import { JournalList } from "@/components/journal-list";

export default function JournalPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <JournalList />
      </div>
    </SiteShell>
  );
}
