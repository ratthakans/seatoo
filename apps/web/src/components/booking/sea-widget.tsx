"use client";

import { useEffect, useState } from "react";
import { Waves } from "lucide-react";
import { label, toneOf } from "@seatoo/design-tokens";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import { conciergeApi, type SeaReport } from "./concierge-api";
import { SEA_DISCLAIMER, forecastDays, shortDay } from "./trip-info";

function Pill({ color, children, className }: { color: string; children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-semibold", className)}
      style={{
        color,
        backgroundColor: `color-mix(in srgb, ${color} 12%, white)`,
        boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 30%, white)`,
      }}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

/**
 * V-8: season badge + the next days' wave level at Koh Lipe (`GET /api/v1/sea`).
 * Guidance only — the boat operators decide whether boats run. The forecast row hides when the source is down.
 */
export function SeaWidget({
  className,
  initial = null,
  compact = false,
}: {
  className?: string;
  initial?: SeaReport | null;
  /** W-5: one row of day levels, no wave heights, no disclaimer (the page shows it next to the widget). */
  compact?: boolean;
}) {
  const { t, l, lang } = useT();
  const [report, setReport] = useState<SeaReport | null>(initial);

  useEffect(() => {
    if (initial) return;
    let cancelled = false;
    conciergeApi
      .sea()
      .then((r) => !cancelled && setReport(r))
      .catch(() => !cancelled && setReport(null));
    return () => {
      cancelled = true;
    };
  }, [initial]);

  if (!report) return null;
  const days = forecastDays(report);

  return (
    <section
      aria-labelledby="sea-widget-title"
      data-season={report.season}
      className={cn("space-y-2 rounded-2xl border border-slate-200 bg-white p-4", className)}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="sea-widget-title" className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Waves className="h-4 w-4 text-brand-700" aria-hidden />
          {t("ทะเลหลีเป๊ะช่วงนี้", "Koh Lipe sea right now")}
        </h2>
        <Pill color={toneOf("season", report.season)}>{label(`season.${report.season}`, lang)}</Pill>
      </div>
      {days.length === 0 && (
        <p className="text-xs font-medium" style={{ color: toneOf("sea", "unavailable") }}>
          {label("sea.unavailable", lang)}
        </p>
      )}
      {days.length > 0 && (
        <ul className="grid grid-cols-3 gap-2" aria-label={t("พยากรณ์คลื่น", "Wave forecast")}>
          {days.map((d) => (
            <li
              key={d.date}
              data-sea-day={d.date}
              data-level={d.level}
              className={cn("rounded-xl bg-slate-50 px-2 text-center", compact ? "py-1" : "py-2")}
            >
              <p className="text-[11px] text-slate-500">{shortDay(d.date, lang)}</p>
              <p className="mt-0.5 text-xs font-semibold" style={{ color: toneOf("sea", d.level) }}>
                {label(`sea.${d.level}`, lang)}
              </p>
              {!compact && (
                <p className="text-[11px] tabular text-slate-500">
                  {t(`คลื่นสูงสุด ${d.waveHeightMaxM} ม.`, `Waves up to ${d.waveHeightMaxM} m`)}
                </p>
              )}
            </li>
          ))}
        </ul>
      )}
      {!compact && <p className="text-xs text-slate-500">{l(SEA_DISCLAIMER)}</p>}
    </section>
  );
}
