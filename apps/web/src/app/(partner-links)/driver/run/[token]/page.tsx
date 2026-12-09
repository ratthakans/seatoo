import { SiteShell } from "@/components/shared/shell";
import { DriverMagicRun } from "@/components/partner-links/driver-magic-run";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "SEATOO Auto-Dispatch — Driver Run",
  robots: { index: false, follow: false },
};

export default async function DriverMagicRunPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <SiteShell>
      <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
        <DriverMagicRun token={token} />
      </div>
    </SiteShell>
  );
}
