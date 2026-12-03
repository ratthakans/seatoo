"use client";

import { AlertTriangle, CheckCircle2, Clock, Plane, Ship, XCircle } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import type { EligibilityList, FlightAvailability } from "./concierge-api";

/** Live result for one flight on one date: eligibility from the API + seats left. */
export function EligibilityResult({ result, list }: { result: FlightAvailability; list: EligibilityList | null }) {
  const { t } = useT();
  const e = result.eligibility;
  const lastBoat = result.lastGuaranteedBoat ?? list?.config.lastGuaranteedBoat;

  if (!e.eligible) {
    return (
      <div className="space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="flex items-center gap-2 font-semibold">
          <XCircle className="h-4 w-4 shrink-0" />
          {e.reason === "unknown_flight"
            ? t(
                `ไม่พบเที่ยวบิน ${e.flightCode} ในตารางเที่ยวบินเช้าที่ลงหาดใหญ่`,
                `We couldn't find ${e.flightCode} among morning arrivals at Hat Yai`,
              )
            : t(`${e.flightCode} ยังไม่เข้าเงื่อนไข`, `${e.flightCode} isn't eligible`)}
        </p>
        {e.reason === "lands_after_cutoff" ? (
          <p>
            {t(
              `เที่ยวบินนี้ลงจอดตามตารางเวลา ${e.scheduledArrival} ซึ่งหลังเวลาตัดรับ ${e.latestCutoff} ของเรือรอบสุดท้ายที่เรารับประกัน${lastBoat ? ` (${lastBoat} จากปากบารา)` : ""} เราจึงไม่สามารถรับประกันการต่อเรือได้ในวันเดียวกัน`,
              `It is scheduled to land at ${e.scheduledArrival}, after the ${e.latestCutoff} cutoff for the last boat we guarantee${lastBoat ? ` (${lastBoat} from Pak Bara)` : ""}, so we can't guarantee a same-day connection.`,
            )}
          </p>
        ) : (
          <p>
            {t(
              "ตรวจสอบรหัสเที่ยวบินอีกครั้ง หรือเลือกเที่ยวบินเช้าจากรายการด้านล่าง",
              "Check the flight number, or pick one of the morning flights below.",
            )}
          </p>
        )}
      </div>
    );
  }

  if (result.seatsLeft <= 0) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        <p className="flex items-center gap-2 font-semibold">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          {t(`${e.flightCode} เต็มแล้วสำหรับวันที่เลือก`, `${e.flightCode} is full for this date`)}
        </p>
        <p className="mt-1">
          {t(
            "เรารับแขกจำนวนจำกัดต่อเที่ยวบินเพื่อให้ดูแลได้ทั่วถึงหากเที่ยวบินล่าช้า ลองเลือกเที่ยวบินอื่นหรือวันอื่น",
            "We take a small number of guests per flight so we can look after everyone if it's delayed. Try another flight or date.",
          )}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
      <p className="flex items-center gap-2 font-semibold">
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        {t(`${e.flightCode} เข้าเงื่อนไข Seamless Arrival Guarantee`, `${e.flightCode} is covered by the Seamless Arrival Guarantee`)}
      </p>
      <dl className="grid grid-cols-3 gap-2 text-center">
        <Stat icon={<Plane className="h-4 w-4" />} label={t("ลงหาดใหญ่", "Lands HDY")} value={e.scheduledArrival ?? "—"} />
        <Stat icon={<Clock className="h-4 w-4" />} label={t("เวลาตัดรับ", "Cutoff")} value={e.cutoff ?? "—"} />
        <Stat icon={<Ship className="h-4 w-4" />} label={t("เรือปากบารา", "Boat")} value={e.boat ?? "—"} />
      </dl>
      <p className="text-xs">
        {result.seatsLeft <= 2
          ? t(
              `เหลือเพียง ${result.seatsLeft} ที่สำหรับเที่ยวบินนี้ในวันที่เลือก`,
              `Only ${result.seatsLeft} seat${result.seatsLeft === 1 ? "" : "s"} left on this flight for the date`,
            )
          : t(`เหลือ ${result.seatsLeft} ที่สำหรับเที่ยวบินนี้ในวันที่เลือก`, `${result.seatsLeft} seats left on this flight for the date`)}
      </p>
    </div>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="min-w-0 rounded-lg bg-white/70 px-1 py-2">
      {/* D-1: icon above the label so "เรือปากบารา" / "ลงหาดใหญ่" fit one line at 375px. */}
      <dt className="flex flex-col items-center gap-0.5 text-[11px] leading-tight text-emerald-800/80">
        {icon}
        <span className="nobr">{label}</span>
      </dt>
      <dd className="mt-0.5 text-base font-bold tabular text-emerald-950">{value}</dd>
    </div>
  );
}

/** Known morning arrivals at HDY with their eligibility (from GET /api/v1/eligibility). */
export function FlightList({
  list,
  onPick,
  selected,
  onlyEligible,
}: {
  list: EligibilityList;
  onPick?: (code: string) => void;
  selected?: string;
  onlyEligible?: boolean;
}) {
  const { t } = useT();
  const rows = onlyEligible ? list.flights.filter((f) => f.eligibility.eligible) : list.flights;
  return (
    <ul className="divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-200 bg-white">
      {rows.map(({ flight, eligibility }) => {
        const content = (
          <>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">
                {flight.code} <span className="font-normal text-slate-500">· {flight.airline}</span>
              </span>
              <span className="block text-xs text-slate-500">
                {flight.from} {flight.depart} → HDY {flight.arrive}
              </span>
            </span>
            {eligibility.eligible ? (
              <span className="shrink-0 text-right text-xs font-semibold text-emerald-700">
                {t("เข้าเงื่อนไข", "Eligible")}
                <span className="block font-normal text-slate-500">{t(`เรือ ${eligibility.boat}`, `${eligibility.boat} boat`)}</span>
              </span>
            ) : (
              <span className="shrink-0 text-right text-xs font-semibold text-slate-400">{t("ลงหลังเวลาตัดรับ", "Lands after cutoff")}</span>
            )}
          </>
        );
        return (
          <li key={flight.code}>
            {onPick ? (
              <button
                type="button"
                onClick={() => onPick(flight.code)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition hover:bg-slate-50",
                  selected === flight.code && "bg-brand-50",
                )}
              >
                {content}
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 px-4 py-3">{content}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
