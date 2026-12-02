import { STAYS, findStay } from "@seatoo/domain/catalog";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/dashboard/partner-shell";
import { ResortDashboard } from "@/components/dashboard/resort-dashboard";

export const dynamic = "force-dynamic";

export default async function ResortDashboardPage({ searchParams }: { searchParams: Promise<{ resort?: string }> }) {
  const user = await getUser();
  const { resort } = await searchParams;
  // Resort users always see their own resort; admin may pick one with ?resort=<slug>.
  const slug = user?.role === "admin" ? resort || STAYS[0]?.slug || null : user?.resortSlug || null;
  const stay = slug ? findStay(slug) : undefined;

  return (
    <PartnerShell
      user={user}
      portalTitle={stay?.name ?? "SEATOO Resort Partner"}
      portalSubtitle="Arrival Sync & commission"
      accentClass="bg-brand-900"
    >
      <ResortDashboard user={user} resortSlug={slug} resortName={stay?.name ?? slug ?? "—"} />
    </PartnerShell>
  );
}
