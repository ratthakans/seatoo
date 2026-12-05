"use client";

import { Check } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import { keepWords } from "@/components/website/keep-words";
import { RETURN_BOATS, returnBoatFlightCodes, returnBoatHint, type ReturnBoat } from "./return-boat";

/** "" = not sure yet, choose later. */
export type ReturnBoatChoice = ReturnBoat | "";

/**
 * Return-boat tiles (B-2) used by the booking form and the ticket page.
 * One tile per boat leaving Koh Lipe, with the HDY flights it makes; `allowLater` adds "choose later".
 */
const INBOUND_MIN_FLIGHT: Record<ReturnBoat, string> = {
  "09:30": "15:30",
  "11:30": "17:30",
  "13:30": "19:30",
};

export function ReturnBoatPicker({
  value,
  onChange,
  allowLater = false,
  labelledBy,
}: {
  value: ReturnBoatChoice;
  onChange: (v: ReturnBoatChoice) => void;
  allowLater?: boolean;
  labelledBy?: string;
}) {
  const { t, lang } = useT();
  return (
    <div role="radiogroup" aria-labelledby={labelledBy} className="grid gap-2 sm:grid-cols-2">
      {RETURN_BOATS.map((boat) => (
        <Tile key={boat} selected={value === boat} onSelect={() => onChange(boat)}>
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="text-base font-bold tabular text-slate-900">{t(`เรือ ${boat}`, `${boat} boat`)}</span>
            <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[10px] font-semibold tabular text-brand-800">
              HDY ≥ {INBOUND_MIN_FLIGHT[boat]}
            </span>
          </span>
          <span className="mt-1 block text-xs text-slate-600">{keepWords(returnBoatHint(boat, lang))}</span>
          <span className="mt-0.5 block font-mono text-[11px] text-slate-400">{returnBoatFlightCodes(boat)}</span>
        </Tile>
      ))}
      {allowLater && (
        <Tile selected={value === ""} onSelect={() => onChange("")}>
          <span className="block text-sm font-semibold text-slate-900">{t("ยังไม่แน่ใจ — เลือกทีหลัง", "Not sure yet — choose later")}</span>
          <span className="mt-0.5 block text-xs text-slate-600">
            {t("เลือกได้ในหน้าตั๋วของคุณก่อนวันเดินทางกลับ", "Pick it on your ticket page before your return day.")}
          </span>
        </Tile>
      )}
    </div>
  );
}

function Tile({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      onClick={onSelect}
      className={cn(
        "relative min-h-[4.5rem] rounded-xl border p-3 pr-9 text-left transition",
        selected ? "border-brand-700 bg-brand-50 ring-1 ring-brand-700" : "border-slate-200 bg-white hover:border-brand-300",
      )}
    >
      {children}
      {selected && <Check className="absolute right-3 top-3 h-4 w-4 text-brand-800" aria-hidden />}
    </button>
  );
}
