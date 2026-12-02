import { notFound } from "next/navigation";
import { readDb } from "@seatoo/server/db";
import { SiteShell } from "@/components/shared/shell";
import { TripTicket } from "@/components/booking/trip-ticket";

export const dynamic = "force-dynamic";

export default async function TripDetailPage(props: { params: Promise<{ code: string }> }) {
  const { code } = await props.params;
  const db = readDb();
  const trip = db.trips.find((t) => t.code === code.toUpperCase());
  if (!trip) notFound();

  const advisory = db.advisories.find((a) => a.destination === trip.destination);
  const splits = db.splits.filter((s) => trip.splitIds.includes(s.id));

  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
        <TripTicket initialTrip={trip} initialAdvisory={advisory} initialSplits={splits} />
      </div>
    </SiteShell>
  );
}
