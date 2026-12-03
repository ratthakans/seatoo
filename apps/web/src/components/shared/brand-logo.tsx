import { useId } from "react";
import { MARK_COLORS as c, MARK_PATHS, type MarkSurface } from "@/components/shared/brand-mark";

/**
 * D-5 · The one SEATOO logo. The mark's drawing lives in brand-mark.ts (also exported as
 * public/brand/*.svg); the wordmark is the brand sans in the navy token.
 */
export function BrandMark({ className = "h-9 w-9", surface = "light" }: { className?: string; surface?: MarkSurface }) {
  const id = useId().replace(/:/g, "");
  const dark = surface === "dark";
  return (
    <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-sun`} x1="52" y1="12" x2="80" y2="42" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.sunFrom} />
          <stop offset="100%" stopColor={c.sunTo} />
        </linearGradient>
        <linearGradient id={`${id}-manta`} x1="14" y1="20" x2="74" y2="76" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.mantaFrom} />
          <stop offset="100%" stopColor={c.mantaTo} />
        </linearGradient>
        <linearGradient id={`${id}-bg`} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={c.bgFrom} />
          <stop offset="100%" stopColor={c.bgTo} />
        </linearGradient>
      </defs>
      {surface !== "bare" &&
        (dark ? (
          <rect width="100" height="100" rx="24" fill={`url(#${id}-bg)`} />
        ) : (
          <rect width="100" height="100" rx="24" fill={c.paper} stroke={c.paperEdge} strokeWidth="1.6" />
        ))}
      <circle cx="67" cy="27" r="15" fill={`url(#${id}-sun)`} />
      <path d={MARK_PATHS.manta} fill={dark ? c.paper : `url(#${id}-manta)`} />
      <path d={MARK_PATHS.glint} fill={dark ? c.glintDark : c.paper} fillOpacity="0.88" />
      <path d={MARK_PATHS.wave} fill={c.wave} />
      <path d={MARK_PATHS.wave2} fill={c.wave} fillOpacity="0.55" />
    </svg>
  );
}

export function SeatooMark({ className = "h-9 w-9", variant = "dark" }: { className?: string; variant?: "icon" | "bare" | "dark" }) {
  const surface: MarkSurface = variant === "bare" ? "bare" : variant === "icon" ? "light" : "dark";
  return <BrandMark className={className} surface={surface} />;
}

/** The wordmark on its own (lower-case "seatoo", brand sans, extra bold). */
export function SeatooWordmark({ className = "text-[21px] text-brand-800" }: { className?: string }) {
  return <span className={`font-extrabold tracking-[-0.04em] select-none ${className}`}>seatoo</span>;
}

export function SeatooLogo({
  variant = "dark",
  size = "md",
  showOpsBadge = false,
  className,
}: {
  variant?: "dark" | "icon";
  size?: "sm" | "md";
  showOpsBadge?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className ?? ""}`}>
      <SeatooMark variant={variant} className={size === "sm" ? "h-8 w-8" : "h-9 w-9"} />
      <span className="flex items-center gap-1.5 leading-none">
        <SeatooWordmark className={`text-brand-800 ${size === "sm" ? "text-[17px]" : "text-[21px]"}`} />
        {showOpsBadge && (
          <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
            Ops
          </span>
        )}
      </span>
    </span>
  );
}
