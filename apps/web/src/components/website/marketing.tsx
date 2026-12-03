import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { ARRIVAL_SYNC_MINUTES, CONCIERGE, CUTOFF_CONFIG, RETURN_REMINDER_HOURS, connectionCutoff } from "@seatoo/domain/concierge";
import { OVERNIGHT_CAP_PER_ROOM } from "@seatoo/domain/guarantee";
import { Img } from "@/components/shared/ui";
import { keepWords } from "./keep-words";

/**
 * Shared building blocks for the v7.1 marketing pages (home, /how-it-works,
 * /guarantee, /for-resorts). Server-safe: no hooks, copy is passed in already
 * translated by the page via `t()`.
 */

/** Local class joiner — `cn` from shared/ui is a client module and can't run here. */
function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

/**
 * Product facts used across the marketing pages and /terms.
 * Read from @seatoo/domain so copy can't drift from what the API charges (P-6).
 */
export const PRODUCT = {
  priceThb: CONCIERGE.pricePerPerson,
  priceUsdApprox: CONCIERGE.priceUsdDisplay,
  parkFeeForeignThb: CONCIERGE.parkFeeIntlOnSite,
  parkFeeThaiThb: CONCIERGE.parkFeeThaiOnSite,
  commissionPct: Math.round(CONCIERGE.resortCommissionRate * 100),
  overnightCapThb: OVERNIGHT_CAP_PER_ROOM,
  exampleBoat: CUTOFF_CONFIG.lastGuaranteedBoat,
  exampleCutoff: connectionCutoff(CUTOFF_CONFIG.lastGuaranteedBoat),
  // Ops service levels (P-23).
  arrivalSyncMinutes: ARRIVAL_SYNC_MINUTES,
  returnConfirmHours: RETURN_REMINDER_HOURS,
} as const;

/**
 * Inbox for resort partnership enquiries (fallback shown next to the form,
 * which posts to /api/v1/partner-leads). Mailbox existence: P-4.
 */
export const PARTNER_EMAIL = "partners@seatoo.co";

/** Thai script reads badly letter-spaced, so the wide tracking is for Latin kickers only. */
export function kickerTracking(text: React.ReactNode) {
  return typeof text === "string" && /[\u0E00-\u0E7F]/.test(text) ? "text-xs tracking-normal" : "text-[11px] tracking-[0.16em]";
}

/** `dark`: on navy/photo backgrounds (no class merging here, so colour is a prop, not a className override). */
export function Kicker({ children, className, dark }: { children: React.ReactNode; className?: string; dark?: boolean }) {
  return (
    <p className={cn("font-bold uppercase", kickerTracking(children), dark ? "text-brand-200" : "text-brand-700", className)}>{children}</p>
  );
}

export function SectionHead({ kicker, title, lead, center }: { kicker: string; title: string; lead?: string; center?: boolean }) {
  return (
    <div className={cn("mb-10 max-w-2xl", center && "mx-auto text-center")}>
      <Kicker>{kicker}</Kicker>
      <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">{keepWords(title)}</h2>
      {lead && <p className="mt-3 text-base leading-relaxed text-neutral-600">{lead}</p>}
    </div>
  );
}

/**
 * Photo hero for the inner marketing pages (W-5): an existing photo, loaded eagerly, under a dark
 * gradient so white copy stays legible at any crop. The copy sets the height.
 */
export function PageHero({
  kicker,
  title,
  lead,
  image,
  imageAlt,
  imageClassName,
  keep = [],
  compact,
  children,
}: {
  kicker: string;
  title: string;
  lead: string;
  image: string;
  imageAlt: string;
  /** Extra classes for the photo, e.g. `object-[center_70%]` to keep the subject in frame on phones. */
  imageClassName?: string;
  /** Extra terms for `keepWords()` in the title. */
  keep?: readonly string[];
  /** Shorter hero for tool pages (/planner) so the form starts near the fold. */
  compact?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden bg-brand-900 text-white">
      <Img priority src={image} alt={imageAlt} className={cn("absolute inset-0 -z-10 h-full w-full", imageClassName)} />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900/95 via-brand-900/65 to-brand-900/35" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900/60 to-transparent" />
      <div className={cn("mx-auto max-w-6xl px-4 sm:px-6", compact ? "pb-10 pt-14 sm:pb-14 sm:pt-20" : "pb-14 pt-24 sm:pb-20 sm:pt-32")}>
        <p
          className={cn(
            "inline-flex rounded-full border border-white/25 bg-black/25 px-3.5 py-1.5 font-bold uppercase text-white backdrop-blur-md",
            kickerTracking(kicker),
          )}
        >
          {kicker}
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl sm:leading-[1.08]">{keepWords(title, keep)}</h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">{keepWords(lead)}</p>
        {children && <div className="mt-8 flex flex-wrap gap-3">{children}</div>}
      </div>
    </section>
  );
}

export function CtaLink({
  href,
  children,
  variant = "primary",
  className,
}: {
  href: string;
  children: React.ReactNode;
  variant?: "primary" | "ghost" | "outline";
  className?: string;
}) {
  const cls = cn(
    "inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-semibold transition",
    variant === "primary" && "bg-coral-500 text-white hover:bg-coral-600",
    variant === "ghost" && "border border-white/25 text-white hover:bg-white/10",
    variant === "outline" && "border border-neutral-300 text-neutral-900 hover:bg-neutral-100",
    className,
  );
  const external = href.startsWith("mailto:") || href.startsWith("http");
  if (external) {
    return (
      <a href={href} className={cls}>
        {children}
        <ArrowUpRight className="h-4 w-4" />
      </a>
    );
  }
  return (
    <Link href={href} className={cls}>
      {children}
      <ArrowUpRight className="h-4 w-4" />
    </Link>
  );
}

/** Illustrative WhatsApp-style message bubble (sample copy, not a real chat). */
export function ChatBubble({ from, time, children }: { from: string; time: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl bg-[#e7f8ee] p-4 text-sm leading-relaxed text-neutral-800 shadow-sm ring-1 ring-[#cdeedb]">
      <p className="mb-1 text-[11px] font-bold uppercase tracking-wide text-[#128C7E]">{from}</p>
      <div>{children}</div>
      <p className="mt-2 text-right text-[11px] text-neutral-500">{time}</p>
    </div>
  );
}
