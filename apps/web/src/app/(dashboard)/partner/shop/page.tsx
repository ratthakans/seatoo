import { readDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/dashboard/partner-shell";
import { ShopPortal } from "@/components/dashboard/portals/shop-portal";

export const dynamic = "force-dynamic";

export default async function ShopPortalPage() {
  const user = await getUser();
  const db = readDb();
  const rentalTrips = db.trips.filter(
    (t) => t.status !== "cancelled" && t.cart.rentals.some((r) => r.qty > 0)
  );

  return (
    <PartnerShell
      user={user}
      portalTitle="Lipe Blue Dive Shop"
      portalSubtitle="Sanitised Gear Rental & Packing Portal"
      accentClass="bg-teal-900"
    >
      <ShopPortal user={user} rentalTrips={rentalTrips} initialRentalOff={db.rentalOff} />
    </PartnerShell>
  );
}
