import { readDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/dashboard/partner-shell";
import { BrandPortal } from "@/components/dashboard/portals/brand-portal";

export const dynamic = "force-dynamic";

export default async function BrandPortalPage() {
  const user = await getUser();
  const tryOnTrips = readDb().trips.filter((t) => t.status !== "cancelled" && t.cart.tryOn.length > 0);

  return (
    <PartnerShell
      user={user}
      portalTitle={user?.brandName ?? "Salty Linen Co."}
      portalSubtitle="Zero-Stock Resort Try-On & Fulfillment Portal"
      accentClass="bg-indigo-950"
    >
      <BrandPortal user={user} tryOnTrips={tryOnTrips} />
    </PartnerShell>
  );
}
