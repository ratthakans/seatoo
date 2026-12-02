import { findPartner } from "@seatoo/domain/catalog";
import { readDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/dashboard/partner-shell";
import { CaptainPortal } from "@/components/dashboard/portals/captain-portal";

export const dynamic = "force-dynamic";

export default async function CaptainPortalPage() {
  const user = await getUser();
  const db = readDb();
  const partnerId = user?.role === "captain" ? user.partnerId ?? "cap-yuso" : "cap-yuso";
  const partner = findPartner(partnerId);

  const jobs = db.trips
    .filter((t) => t.status !== "cancelled" && t.status !== "pending_payment")
    .flatMap((trip) =>
      trip.legs
        .filter((leg) => leg.partnerId === partnerId && (leg.type === "longtail" || leg.type === "experience" || leg.type === "return"))
        .map((leg) => ({ trip, leg }))
    )
    .sort((a, b) => (a.leg.date + a.leg.time > b.leg.date + b.leg.time ? -1 : 1));

  const payouts = db.payouts.filter((p) => p.partnerId === partnerId);
  const advisory = db.advisories.find((a) => a.destination === "koh-lipe");

  return (
    <PartnerShell
      user={user}
      portalTitle={partner?.name ?? "Boat Captain Portal"}
      portalSubtitle={partner?.vehicle ?? "Longtail & Yacht Operations"}
      accentClass="bg-brand-800"
    >
      <CaptainPortal
        user={user}
        partner={partner}
        initialJobs={jobs}
        initialPayouts={payouts}
        initialAdvisory={advisory}
      />
    </PartnerShell>
  );
}
