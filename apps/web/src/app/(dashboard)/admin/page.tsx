import { readDb, today } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/dashboard/partner-shell";
import { AdminConsole } from "@/components/dashboard/admin-console";
import type { FmBookingRow } from "@/components/dashboard/ops-guarantee";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getUser();
  const db = readDb();
  const advisory = db.advisories.find((a) => a.destination === "koh-lipe");

  // Force-majeure picker: confirmed concierge bookings from today on (admin only).
  // TODO(PM): replace with GET /api/v1/ops/bookings?date= once it exists.
  const from = today();
  const conciergeBookings: FmBookingRow[] =
    user?.role === "admin"
      ? db.bookings
          .filter((b) => b.status === "confirmed" && b.date >= from)
          .sort((a, b) => (a.date + a.boat).localeCompare(b.date + b.boat))
          .map((b) => ({
            code: b.code,
            guest: b.contact.name,
            pax: b.quote.pax,
            date: b.date,
            flight: `${b.flight.code} ${b.flight.scheduledArrival}`,
            boat: b.boat,
            guarantee: db.guaranteeCases.find((c) => c.id === b.guaranteeCaseId)?.status ?? null,
          }))
      : [];

  return (
    <PartnerShell
      user={user}
      portalTitle="SEATOO Operations"
      portalSubtitle="Guarantee cases, force majeure, delay log & dispatch"
      accentClass="bg-slate-950"
    >
      <AdminConsole
        user={user}
        initialTrips={db.trips}
        initialPayouts={db.payouts}
        initialAdvisory={advisory}
        conciergeBookings={conciergeBookings}
      />
    </PartnerShell>
  );
}
