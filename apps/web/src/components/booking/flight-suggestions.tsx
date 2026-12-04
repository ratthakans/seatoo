"use client";

import { label } from "@seatoo/design-tokens";
import { Check, ExternalLink, Plane, Ship } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import type { EligibilityList, ReturnFlight } from "./concierge-api";
import { canPick, flightsThatMakeTheBoat, seatsText } from "./trip-info";

/** Opens the airline's own site. SEATOO doesn't sell air tickets (plan v8 §3.4). */
function AirlineLink({ href, flight }: { href: string; flight: string }) {
  const { lang } = useT();
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener"
      data-airline-link={flight}
      className="inline-flex items-center gap-1 whitespace-nowrap text-xs font-medium text-brand-800 underline underline-offset-2 hover:text-brand-900"
    >
      {label("flight.book_with_airline", lang)}
      <ExternalLink className="h-3 w-3 shrink-0" aria-hidden />
    </a>
  );
}

/**
 * V-12: flights into Hat Yai that make the boat on `date` (from `GET /api/v1/eligibility?date=`), with seats left
 * and a link to book with the airline. Picking one fills the flight in the booking form.
 */
export function BoatFlightPicker({
  list,
  date,
  selected,
  onPick,
}: {
  list: EligibilityList;
  date: string;
  selected?: string;
  onPick: (code: string) => void;
}) {
  const { t, lang } = useT();
  const rows = flightsThatMakeTheBoat(list);
  return (
    <section aria-labelledby="boat-flights-title" className="space-y-2">
      <div>
        <h3 id="boat-flights-title" className="text-sm font-semibold text-slate-900">
          {t(`เที่ยวบินที่ลงหาดใหญ่ทันเรือ วันที่ ${date}`, `Flights into Hat Yai that make the boat on ${date}`)}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          {t(
            "SEATOO ไม่ได้ขายตั๋วเครื่องบิน จองเที่ยวบินกับสายการบินเอง แล้วกลับมาเลือกเที่ยวบินนั้นที่นี่ (หรือพิมพ์เลขเที่ยวบิน)",
            "SEATOO doesn't sell air tickets. Book your flight with the airline yourself, then come back and pick it here (or type the flight number).",
          )}
        </p>
      </div>
      {rows.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">
          {t("ยังไม่มีเที่ยวบินที่ทันเรือในรายการของเรา", "No flights in our list make the boat yet.")}
        </p>
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {rows.map((f) => {
            const { flight, eligibility, airlineUrl, seatsLeft } = f;
            const open = canPick(f);
            const isSelected = selected === flight.code;
            return (
              <li
                key={flight.code}
                data-flight={flight.code}
                className={cn("flex items-start justify-between gap-3 px-4 py-3", isSelected && "bg-brand-50")}
              >
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold text-slate-900">
                    {flight.code} <span className="font-normal text-slate-500">· {flight.airline}</span>
                  </p>
                  <p className="flex flex-wrap items-center gap-x-1 text-xs text-slate-600">
                    <Plane className="h-3 w-3 shrink-0" aria-hidden />
                    {flight.from} {flight.depart} → HDY <span className="font-semibold tabular text-slate-900">{flight.arrive}</span>
                    {eligibility.boat && (
                      <span className="nobr text-slate-500">· {t(`เรือ ${eligibility.boat}`, `${eligibility.boat} boat`)}</span>
                    )}
                  </p>
                  <p className={cn("text-xs font-medium", open ? "text-emerald-700" : "text-red-700")} data-seats={seatsLeft}>
                    {seatsText(seatsLeft, lang)}
                  </p>
                  {airlineUrl && <AirlineLink href={airlineUrl} flight={flight.code} />}
                </div>
                <button
                  type="button"
                  disabled={!open}
                  aria-pressed={isSelected}
                  onClick={() => onPick(flight.code)}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition",
                    !open
                      ? "cursor-not-allowed bg-slate-100 text-slate-400"
                      : isSelected
                        ? "bg-brand-800 text-white"
                        : "border border-brand-200 bg-white text-brand-800 hover:bg-brand-50",
                  )}
                >
                  {!open ? (
                    label("flight.full", lang)
                  ) : isSelected ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden /> {t("เลือกแล้ว", "Selected")}
                    </>
                  ) : (
                    t(`เลือก ${flight.code}`, `Pick ${flight.code}`)
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** V-12: flights home from Hat Yai and the Koh Lipe boat that makes each one. Information only. */
export function ReturnFlightSuggestions({ flights, returnDate }: { flights: ReturnFlight[]; returnDate?: string }) {
  const { t } = useT();
  if (!flights.length) return null;
  return (
    <section aria-labelledby="return-flights-title" className="space-y-2">
      <div>
        <h3 id="return-flights-title" className="text-sm font-semibold text-slate-900">
          {returnDate
            ? t(`เที่ยวบินขากลับจากหาดใหญ่ วันที่ ${returnDate}`, `Flights home from Hat Yai on ${returnDate}`)
            : t("เที่ยวบินขากลับจากหาดใหญ่", "Flights home from Hat Yai")}
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          {t(
            "แนะนำเพื่อประกอบการวางแผนเท่านั้น จองเที่ยวบินกับสายการบินเอง และเลือกรอบเรือที่ทันเที่ยวบินนั้น",
            "Suggestions to help you plan. Book the flight with the airline yourself and take the boat that makes it.",
          )}
        </p>
      </div>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {flights.map((r) => (
          <li key={r.code} data-return-flight={r.code} className="flex items-start justify-between gap-3 px-4 py-3">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-slate-900">
                {r.code} <span className="font-normal text-slate-500">· {r.airline}</span>
              </p>
              <p className="flex flex-wrap items-center gap-x-1 text-xs text-slate-600">
                <Plane className="h-3 w-3 shrink-0" aria-hidden />
                {t("ออกจาก HDY", "Departs HDY")} <span className="font-semibold tabular text-slate-900">{r.departHdy}</span>
              </p>
              <p className="flex items-center gap-1 text-xs text-slate-500">
                <Ship className="h-3 w-3 shrink-0" aria-hidden />
                {t(`เรือจากหลีเป๊ะ ${r.recommendedBoat}`, `${r.recommendedBoat} boat from Koh Lipe`)}
              </p>
            </div>
            {r.airlineUrl && <AirlineLink href={r.airlineUrl} flight={r.code} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
