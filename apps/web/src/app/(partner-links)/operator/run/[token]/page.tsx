import { SiteShell } from "@/components/shared/shell";
import { OperatorMagicRun } from "@/components/partner-links/operator-magic-run";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "SEATOO Captain Magic Link — Operator Run",
  robots: { index: false, follow: false },
};

export default async function OperatorMagicRunPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  return (
    <SiteShell minimal>
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-6">
        <OperatorMagicRun token={token} />
      </div>
    </SiteShell>
  );
}
