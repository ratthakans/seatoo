import { findPartner } from "@seatoo/domain/catalog";
import { readDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/dashboard/partner-shell";
import { DriverPortal } from "@/components/dashboard/portals/driver-portal";

export const dynamic = "force-dynamic";

export default async function DriverPortalPage() {
  const user = await getUser();
  const db = readDb();
  const partnerId = user?.role === "driver" ? user.partnerId ?? "drv-ek" : "drv-ek";
  const partner = findPartner(partnerId);

  const jobs = db.trips
    .filter((t) => t.status !== "cancelled" && t.status !== "pending_payment")
    .flatMap((trip) => trip.legs.filter((leg) => leg.type === "van" && leg.partnerId === partnerId).map((leg) => ({ trip, leg })))
    .sort((a, b) => (a.leg.date + a.leg.time > b.leg.date + b.leg.time ? -1 : 1));

  const payouts = db.payouts.filter((p) => p.partnerId === partnerId);

  return (
    <PartnerShell
      user={user}
      portalTitle={`Hong Move EV Fleet · ${partner?.name.replace(" (Hong Move EV)", "") ?? "Driver"}`}
      portalSubtitle={partner?.vehicle ?? "Official 100% EV Airport Transfer (HDY ↔ Pak Bara)"}
    >
      <DriverPortal user={user} partner={partner} initialJobs={jobs} initialPayouts={payouts} />
    </PartnerShell>
  );
}
