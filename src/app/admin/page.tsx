import { readDb } from "@/lib/db";
import { getUser } from "@/lib/session";
import { PartnerShell } from "@/components/partner-shell";
import { AdminConsole } from "@/components/admin-console";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getUser();
  const db = readDb();
  const advisory = db.advisories.find((a) => a.destination === "koh-lipe");

  return (
    <PartnerShell
      user={user}
      portalTitle="Seatoo Operations HQ"
      portalSubtitle="Dispatch, Sea Advisory, Payouts & Unit Economics"
      accentClass="bg-slate-950"
    >
      <AdminConsole
        user={user}
        initialTrips={db.trips}
        initialPayouts={db.payouts}
        initialAdvisory={advisory}
      />
    </PartnerShell>
  );
}
