import { STAYS, findStay } from "@/lib/catalog";
import { readDb } from "@/lib/db";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/partner-shell";
import { ResortDashboard } from "@/components/resort-dashboard";

export const dynamic = "force-dynamic";

export default async function ResortDashboardPage() {
  const user = await getUser();
  const slug = user?.resortSlug ?? STAYS[0].slug;
  const stay = findStay(slug) ?? STAYS[0];
  const arrivals = readDb().trips.filter(
    (t) =>
      t.status !== "cancelled" &&
      (t.cart.stay?.slug === stay.slug || t.cart.source?.slug === stay.slug)
  );

  return (
    <PartnerShell
      user={user}
      portalTitle={stay.name}
      portalSubtitle="Beachfront Resort Partner Dashboard"
      accentClass="bg-brand-900"
    >
      <ResortDashboard user={user} stay={stay} arrivals={arrivals} />
    </PartnerShell>
  );
}
