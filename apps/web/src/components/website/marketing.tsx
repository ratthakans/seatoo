import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CONCIERGE, CUTOFF_CONFIG, connectionCutoff } from "@seatoo/domain/concierge";
import { OVERNIGHT_CAP_PER_ROOM } from "@seatoo/domain/guarantee";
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
  // Ops service levels — not in @seatoo/domain yet.
  arrivalSyncMinutes: 15,
  returnConfirmHours: 24,
} as const;

/**
 * Inbox for resort partnership enquiries (fallback shown next to the form,
 * which posts to /api/v1/partner-leads). Mailbox existence: P-4.
 */
export const PARTNER_EMAIL = "partners@seatoo.co";

export function Kicker({ children, className }: { children: React.ReactNode; className?: string }) {
  return <p className={cn("text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700", className)}>{children}</p>;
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

/** Dark hero used on the inner marketing pages. */
export function PageHero({ kicker, title, lead, children }: { kicker: string; title: string; lead: string; children?: React.ReactNode }) {
  return (
    <section className="bg-brand-900 text-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">{kicker}</p>
        <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-[-0.03em] sm:text-5xl sm:leading-[1.08]">{keepWords(title)}</h1>
        <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">{keepWords(lead)}</p>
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

/** Route strip: HDY → Pak Bara → Koh Lipe. */
export function RouteStrip({ stops, dark }: { stops: { label: string; sub: string }[]; dark?: boolean }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-3">
      {stops.map((s, i) => (
        <li
          key={s.label}
          className={cn("rounded-2xl p-5", dark ? "bg-white/10 text-white ring-1 ring-white/15" : "border border-[#e7e2d8] bg-white")}
        >
          <p className={cn("text-[11px] font-bold tracking-[0.14em]", dark ? "text-brand-200" : "text-brand-700")}>
            {String(i + 1).padStart(2, "0")}
          </p>
          <p className={cn("mt-1 text-base font-bold", dark ? "text-white" : "text-neutral-900")}>{keepWords(s.label)}</p>
          <p className={cn("mt-1 text-sm leading-relaxed", dark ? "text-white/75" : "text-neutral-600")}>{s.sub}</p>
        </li>
      ))}
    </ol>
  );
}
