"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { DEFAULT_ROUTE, routeById, type RouteId } from "@seatoo/domain/routes";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import { heroTarget, homeIslands } from "./islands";

/**
 * W-3 home hero: choose an island (+ date for a bookable one).
 * Bookable island → /book?island=…&date=… · coming-soon island → its island page (waitlist there).
 */
export function HeroIslandPicker({ minDate, className }: { minDate: string; className?: string }) {
  const router = useRouter();
  const { lang, t, l } = useT();
  const [island, setIsland] = useState<RouteId>(DEFAULT_ROUTE);
  const [date, setDate] = useState("");
  const islands = homeIslands();
  const live = islands.filter((r) => r.status === "live");
  const soon = islands.filter((r) => r.status === "soon");
  const selected = routeById(island) ?? islands[0];
  const bookable = selected.status === "live";

  function submit(e: FormEvent) {
    e.preventDefault();
    router.push(heroTarget(selected, bookable ? date : undefined));
  }

  const fieldCls =
    "h-12 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-4 text-base text-slate-900 focus:border-brand-500 focus:outline-none focus:ring-4 focus:ring-brand-100";

  return (
    <form
      aria-label={t("เลือกเกาะและวันเดินทาง", "Choose your island and date")}
      onSubmit={submit}
      data-testid="hero-island-picker"
      className={cn("grid gap-4 rounded-2xl bg-white p-4 shadow-pop sm:grid-cols-[1fr_1fr_auto] sm:items-end", className)}
    >
      <div className="min-w-0">
        <label htmlFor="hero-island" className="mb-2 block text-sm font-semibold text-slate-700">
          {t("เกาะ", "Island")}
        </label>
        <select id="hero-island" value={island} onChange={(e) => setIsland(e.target.value as RouteId)} className={fieldCls}>
          <optgroup label={label("route.live", lang)}>
            {live.map((r) => (
              <option key={r.id} value={r.id}>
                {l(r.island)}
              </option>
            ))}
          </optgroup>
          <optgroup label={label("route.soon", lang)}>
            {soon.map((r) => (
              <option key={r.id} value={r.id}>
                {l(r.island)}
              </option>
            ))}
          </optgroup>
        </select>
      </div>
      <div className="min-w-0">
        <label htmlFor="hero-date" className="mb-2 block text-sm font-semibold text-slate-700">
          {t("วันที่ลงเครื่อง", "Landing date")}
        </label>
        {bookable ? (
          <input id="hero-date" type="date" min={minDate} value={date} onChange={(e) => setDate(e.target.value)} className={fieldCls} />
        ) : (
          <p id="hero-date" className="flex h-12 items-center rounded-xl bg-linen px-4 text-sm text-slate-600">
            {t("ยังไม่เปิดจอง", "Not open for booking yet")}
          </p>
        )}
      </div>
      <button
        type="submit"
        className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-coral-500 px-6 text-base font-semibold text-white transition hover:bg-coral-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
      >
        {bookable ? t("ดูการเดินทาง", "See your trip") : t("ดูเกาะนี้", "See this island")}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </button>
    </form>
  );
}
