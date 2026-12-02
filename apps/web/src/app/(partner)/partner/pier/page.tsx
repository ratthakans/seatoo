import { readDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/partner/partner-shell";
import { PierPortal } from "@/components/partner/portals/pier-portal";

export const dynamic = "force-dynamic";

export default async function PierPortalPage() {
  const user = await getUser();
  const db = readDb();
  const manifest = db.trips
    .filter((t) => t.status !== "cancelled" && t.status !== "pending_payment")
    .flatMap((trip) => trip.legs.filter((leg) => leg.type === "pier").map((leg) => ({ trip, leg })))
    .sort((a, b) => (a.leg.date + a.leg.time > b.leg.date + b.leg.time ? -1 : 1));

  return (
    <PartnerShell
      user={user}
      portalTitle="Pak Bara Pier Fast-Track Desk"
      portalSubtitle="Speedboat Manifest & 1-QR Boarding Counter"
      accentClass="bg-brand-900"
    >
      <PierPortal user={user} initialManifest={manifest} />
    </PartnerShell>
  );
}
