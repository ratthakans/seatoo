import Link from "next/link";
import { ShieldCheck, Ship } from "lucide-react";
import type { Lang } from "@seatoo/design-tokens";
import { RouteGraphic } from "@/components/shared/route-graphic";
import { keepWords } from "@/components/website/keep-words";

/**
 * Two-column frame for /login, /register and /register/partner: a navy brand panel
 * (promise + route graphic, hidden on small screens) next to the form card.
 */
export function AuthLayout({
  lang,
  kicker,
  title,
  lead,
  aside,
  children,
  wide,
}: {
  lang: Lang;
  kicker: string;
  title: string;
  lead?: React.ReactNode;
  aside: { title: string; points: string[] };
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="bg-[var(--st-sand)]">
      <div
        className={`mx-auto grid gap-8 px-4 py-10 sm:px-6 sm:py-14 ${wide ? "max-w-5xl lg:grid-cols-[1fr_1.4fr]" : "max-w-4xl md:grid-cols-2"}`}
      >
        <aside className={`hidden flex-col justify-between rounded-3xl bg-brand-900 p-8 text-white ${wide ? "lg:flex" : "md:flex"}`}>
          <div>
            <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-200">
              <Ship className="h-4 w-4" /> SEATOO
            </p>
            <p className="mt-6 text-2xl font-bold leading-snug tracking-[-0.02em]">{keepWords(aside.title)}</p>
            <ul className="mt-6 space-y-3 text-sm text-white/80">
              {aside.points.map((p) => (
                <li key={p} className="flex gap-2">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-200" />
                  <span>{keepWords(p)}</span>
                </li>
              ))}
            </ul>
          </div>
          {/* D-5: the shared route graphic (its aria-label reads the three stops). */}
          <RouteGraphic lang={lang} tone="light" className="mt-12" />
        </aside>

        <section className="rounded-3xl border border-[var(--st-hairline)] bg-white p-6 shadow-sm sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">{kicker}</p>
          <h1 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-[var(--st-ink)] sm:text-3xl">{keepWords(title)}</h1>
          {lead && <div className="mt-2 text-sm leading-relaxed text-[var(--st-muted)]">{lead}</div>}
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </div>
  );
}

export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="font-semibold text-brand-800 underline underline-offset-2">
      {children}
    </Link>
  );
}
