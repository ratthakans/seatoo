import { readDb } from "@seatoo/server/db";
import { getUser } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { TripsList } from "@/components/booking/trips-list";

export const dynamic = "force-dynamic";

export default async function TripsPage() {
  const user = await getUser();
  const trips = user ? readDb().trips.filter((t) => t.userId === user.id) : [];

  return (
    <SiteShell>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
        <TripsList user={user} trips={trips} />
      </div>
    </SiteShell>
  );
}
