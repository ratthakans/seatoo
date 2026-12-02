import { addDays, transferOptions } from "@seatoo/domain/engine";
import { readDb, today } from "@seatoo/server/db";
import { SiteShell } from "@/components/shared/shell";
import { SearchBar } from "@/components/shared/search-bar";
import { SearchResults } from "@/components/booking/search-results";

export const dynamic = "force-dynamic";

export default async function SearchPage(props: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await props.searchParams;
  const from = typeof sp.from === "string" ? sp.from : "hdy";
  const to = typeof sp.to === "string" ? sp.to : "koh-lipe";
  const date = typeof sp.date === "string" ? sp.date : addDays(today(), 7);
  const returnDate = typeof sp.returnDate === "string" ? sp.returnDate : addDays(date, 3);
  const pax = Math.max(1, Math.min(12, Number(sp.pax) || 2));
  const flightCode = typeof sp.flight === "string" ? sp.flight : from === "hdy" ? "FD3102" : undefined;
  const flightTime = typeof sp.time === "string" ? sp.time : from === "hdy" ? "08:05" : "08:00";
  const initialVan =
    sp.van === "hongmove-ev" || sp.van === "hongmove-mpv" || sp.van === "join"
      ? sp.van
      : undefined;

  const options = transferOptions(from, date, flightTime, readDb().inventory);

  return (
    <SiteShell>
      <div className="border-b border-slate-200 bg-slate-50/70 py-4">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <SearchBar compact />
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <SearchResults
          from={from}
          to={to}
          date={date}
          returnDate={returnDate}
          pax={pax}
          flightCode={flightCode}
          flightTime={flightTime}
          initialVan={initialVan}
          options={options}
        />
      </div>
    </SiteShell>
  );
}
