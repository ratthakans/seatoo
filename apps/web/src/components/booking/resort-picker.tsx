"use client";

import Link from "next/link";
import { ArrowRight, MapPin } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import { PARTNER_RESORTS, resortBookingHref } from "./resort-links";

/**
 * W-4: pick the partner resort you're staying at → `/r/[slug]` (with the flight and date carried over
 * when known). Used on /planner after an eligible check and on the home page.
 * `grid`: compact tiles, two columns from `sm` (home page, D-1) instead of one long list.
 */
export function ResortPicker({
  flight,
  date,
  dark,
  grid,
  className,
}: {
  flight?: string;
  date?: string;
  dark?: boolean;
  grid?: boolean;
  className?: string;
}) {
  const { t, l } = useT();
  return (
    <ul
      aria-label={t("รีสอร์ตพาร์ทเนอร์บนเกาะหลีเป๊ะ", "Partner resorts on Koh Lipe")}
      className={cn(
        grid
          ? cn(
              "grid gap-2 sm:grid-cols-2 [&>li]:overflow-hidden [&>li]:rounded-xl [&>li]:border",
              dark ? "[&>li]:border-white/15" : "[&>li]:border-slate-200 [&>li]:bg-white",
            )
          : cn(
              "divide-y overflow-hidden rounded-xl border",
              dark ? "divide-white/10 border-white/15" : "divide-slate-100 border-slate-200 bg-white",
            ),
        className,
      )}
    >
      {PARTNER_RESORTS.map((r) => (
        <li key={r.slug}>
          <Link
            href={resortBookingHref(r.slug, { flight, date })}
            className={cn(
              "flex h-full items-center justify-between gap-3 text-left transition",
              grid ? "px-3.5 py-2.5" : "px-4 py-3",
              dark ? "hover:bg-white/10" : "hover:bg-slate-50",
            )}
          >
            <span className="min-w-0">
              <span className={cn("block text-sm font-semibold", dark ? "text-white" : "text-slate-900")}>{r.name}</span>
              <span className={cn("flex items-center gap-1 text-xs", dark ? "text-white/70" : "text-slate-500")}>
                <MapPin className="h-3 w-3 shrink-0" />
                {l(r.beach)}
              </span>
            </span>
            <ArrowRight className={cn("h-4 w-4 shrink-0", dark ? "text-white/70" : "text-brand-700")} />
          </Link>
        </li>
      ))}
    </ul>
  );
}
