import { Bus, Plane, Ship, Sun } from "lucide-react";
import type { Lang } from "@seatoo/design-tokens";
import { CUTOFF_CONFIG } from "@seatoo/domain/concierge";

/**
 * D-5 · The route graphic: HDY airport —van— Pak Bara pier —speedboat— Koh Lipe.
 * One drawing for every product surface (website hero/ticket, sign-in, backoffice headers).
 * `tone="light"` for dark backgrounds. Pure markup, no client state: usable in server components.
 */
export const ROUTE_STOPS = [
  { code: "HDY", th: "สนามบินหาดใหญ่", en: "Hat Yai airport", icon: Plane },
  { code: "PBR", th: "ท่าเรือปากบารา", en: "Pak Bara pier", icon: Ship },
  { code: "LIPE", th: "เกาะหลีเป๊ะ", en: "Koh Lipe", icon: Sun },
] as const;

export function routeLegs(lang: Lang) {
  const vanHours = CUTOFF_CONFIG.vanMin / 60;
  return [
    { icon: Bus, label: lang === "th" ? `รถตู้ ~${vanHours} ชม.` : `Van ~${vanHours} h` },
    { icon: Ship, label: lang === "th" ? "สปีดโบ๊ท" : "Speedboat" },
  ];
}

export function RouteGraphic({
  lang,
  tone = "dark",
  compact = false,
  className = "",
}: {
  lang: Lang;
  tone?: "dark" | "light";
  /** Codes only (HDY · Pak Bara · Koh Lipe), no leg labels: for tight headers. */
  compact?: boolean;
  className?: string;
}) {
  const ink = tone === "light" ? "text-white" : "text-brand-800";
  const sub = tone === "light" ? "text-white/65" : "text-neutral-500";
  const line = tone === "light" ? "border-white/35" : "border-brand-200";
  const dot = tone === "light" ? "bg-white text-brand-800" : "bg-brand-800 text-white";
  const legs = routeLegs(lang);
  return (
    <div
      className={`flex items-start ${className}`}
      role="img"
      aria-label={ROUTE_STOPS.map((s) => s[lang]).join(" → ")}
      data-testid="route-graphic"
    >
      {ROUTE_STOPS.map((stop, i) => {
        const Icon = stop.icon;
        const leg = legs[i];
        return (
          <div key={stop.code} className={`flex items-start ${leg ? "min-w-0 flex-1" : ""}`}>
            <div className="flex w-[4.5rem] shrink-0 flex-col items-center text-center sm:w-20">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full ${dot}`}>
                <Icon className="h-4 w-4" aria-hidden />
              </span>
              <span className={`mt-1.5 text-[11px] font-bold tracking-wide ${ink}`}>{stop.code}</span>
              {!compact && <span className={`whitespace-nowrap text-[11px] leading-tight ${sub}`}>{stop[lang]}</span>}
            </div>
            {leg && (
              <div className="relative mt-4 min-w-6 flex-1">
                <div className={`border-t-2 border-dashed ${line}`} />
                {!compact && (
                  <span className={`absolute inset-x-0 -top-5 flex items-center justify-center gap-1 text-[10px] ${sub}`}>
                    <leg.icon className="h-3 w-3" aria-hidden />
                    <span className="whitespace-nowrap">{leg.label}</span>
                  </span>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
