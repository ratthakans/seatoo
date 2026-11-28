import { fetchAirportSchedule } from "@/lib/flights-api";
import { SiteShell } from "@/components/shell";
import { LiveFlightBoard } from "@/components/live-flight-board";

export const dynamic = "force-dynamic";

export default async function FlightsPage() {
  const initialData = await fetchAirportSchedule("HDY");

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
        <LiveFlightBoard initialData={initialData} />
      </div>
    </SiteShell>
  );
}
