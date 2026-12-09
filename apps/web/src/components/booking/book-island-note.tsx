import Link from "next/link";
import { ArrowRight, Info } from "lucide-react";
import { loc } from "@seatoo/domain/format";
import { DEFAULT_ROUTE, routeById } from "@seatoo/domain/routes";
import type { Lang } from "@seatoo/domain/types";
import { islandInfoHref, type BookIsland } from "./resort-links";

/**
 * W-4: `/book?island=<id>` for an island that can't be booked yet (or isn't one of ours) — a short, honest
 * note instead of a booking form that would only fail. No hooks: works in the server page.
 */
export function BookIslandNote({ island, lang }: { island: Exclude<BookIsland, { kind: "live" }>; lang: Lang }) {
  const t = (th: string, en: string) => (lang === "th" ? th : en);
  const name = island.kind === "not_live" ? loc(island.route.island, lang) : "";
  // `/book` without `?island=` books the default route (Koh Lipe) — the one live route today.
  const open = loc(routeById(DEFAULT_ROUTE)!.island, lang);
  return (
    <div
      data-testid="book-island-note"
      className="space-y-4 rounded-2xl border border-stone-hairline bg-white p-5 text-sm text-slate-700 sm:p-6"
    >
      <p className="flex items-start gap-2">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
        <span>
          {island.kind === "not_live"
            ? t(`${name} ยังไม่เปิดจองกับ SEATOO ตอนนี้เปิดจองเฉพาะ${open}`, `${name} isn't open for booking yet. Right now you can book ${open}.`)
            : t(`ไม่พบเกาะนี้ ตอนนี้เปิดจองเฉพาะ${open}`, `We don't know that island. Right now you can book ${open}.`)}
        </span>
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link
          href="/book"
          className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-brand-900 px-5 font-semibold text-white transition hover:bg-brand-800"
        >
          {t(`จองไป${open}`, `Book ${open}`)}
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href={islandInfoHref(island)}
          className="inline-flex h-11 items-center justify-center rounded-xl border border-stone-hairline px-5 font-semibold text-brand-800 transition hover:bg-linen"
        >
          {island.kind === "not_live" ? t(`ข้อมูลการเดินทางไป${name}`, `How to get to ${name}`) : t("ดูเกาะทั้งหมด", "See all islands")}
        </Link>
      </div>
    </div>
  );
}
