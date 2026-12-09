"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Clock, Search } from "lucide-react";
import { JOURNAL_ARTICLES, JOURNAL_CATEGORIES, JournalCategory } from "@seatoo/domain/journal";
import { fmtDate } from "@seatoo/domain/format";
import { useT } from "@/components/shared/providers";
import { lipePhoto } from "./island-status";
import { Img, Input, cn } from "@/components/shared/ui";
import { TYPE } from "@/components/shared/type-scale";
import { keepWords } from "./keep-words";
import { authorName, readTime } from "./journal-copy";

/** `initialCat`: from `/journal?cat=` (the sea-category menu, V-11). */
export function JournalList({ initialCat = "all" }: { initialCat?: "all" | JournalCategory }) {
  const { lang, t, l } = useT();
  const [cat, setCat] = useState<"all" | JournalCategory>(initialCat);
  const [query, setQuery] = useState("");

  const featured = JOURNAL_ARTICLES.find((a) => a.featured) ?? JOURNAL_ARTICLES[0];

  const filtered = useMemo(() => {
    return JOURNAL_ARTICLES.filter((a) => {
      if (cat !== "all" && a.category !== cat) return false;
      if (!query.trim()) return true;
      const q = query.toLowerCase();
      return (
        a.title.th.toLowerCase().includes(q) ||
        a.title.en.toLowerCase().includes(q) ||
        a.excerpt.th.toLowerCase().includes(q) ||
        a.excerpt.en.toLowerCase().includes(q)
      );
    });
  }, [cat, query]);

  const showFeaturedHero = cat === "all" && !query.trim();
  const gridArticles = showFeaturedHero ? filtered.filter((a) => a.slug !== featured.slug) : filtered;

  return (
    <div className="space-y-12">
      {/* Header + Search */}
      <div className="flex flex-col justify-between gap-6 border-b border-stone-hairline pb-8 md:flex-row md:items-end">
        <div>
          <h1 className={`${TYPE.h1} text-neutral-900`}>{t("คู่มือเกาะ", "Island guides")}</h1>
          <p className={`${TYPE.body} mt-2 max-w-2xl text-neutral-600`}>
            {t(
              "หาด ดำน้ำ พายเรือ ของกิน การเดินทาง และวางแผนทริปบนเกาะหลีเป๊ะ",
              "Beaches, diving, paddling, food, getting there and trip planning on Koh Lipe.",
            )}
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-neutral-400" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("ค้นหา เช่น ดำน้ำ, หาด", "Search, e.g. diving, beach")}
            className="rounded-full pl-10"
          />
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
        {JOURNAL_CATEGORIES.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCat(c.id)}
            className={cn(
              "shrink-0 rounded-full px-4 py-2 text-xs font-semibold transition",
              cat === c.id ? "bg-brand-900 text-white" : "border border-stone-hairline bg-white text-neutral-700 hover:bg-linen",
            )}
          >
            {l(c.label)}
          </button>
        ))}
      </div>

      {/* Featured Story */}
      {showFeaturedHero && (
        <Link
          href={`/journal/${featured.slug}`}
          className="group grid gap-6 overflow-hidden rounded-3xl border border-stone-hairline bg-linen p-4 transition hover:border-neutral-300 lg:grid-cols-12 lg:items-center lg:p-5"
        >
          <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-neutral-200 lg:col-span-7">
            <Img
              priority
              src={lipePhoto(featured.image)}
              alt={l(featured.title)}
              className="h-full w-full transition duration-700 group-hover:scale-105"
            />
          </div>
          <div className="space-y-4 px-2 py-2 lg:col-span-5 lg:px-4">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
              <span>{t("แนะนำ", "Featured")}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1 text-neutral-500">
                <Clock className="h-3 w-3" /> {readTime(featured.readMin, lang)}
              </span>
            </div>
            <h2 className="text-2xl font-bold leading-snug tracking-tight text-neutral-900 group-hover:text-brand-700 sm:text-3xl">
              {keepWords(l(featured.title))}
            </h2>
            <p className="text-sm leading-relaxed text-neutral-600">{l(featured.excerpt)}</p>
            <div className="flex items-center justify-between pt-2 text-xs text-neutral-500">
              <span>
                {authorName(lang)} · {fmtDate(featured.publishedAt, lang)}
              </span>
              <span className="inline-flex items-center gap-1 font-semibold text-neutral-900">
                {t("อ่านต่อ", "Read")} <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </Link>
      )}

      {/* Editorial Grid */}
      <div className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {gridArticles.map((article) => {
          const catObj = JOURNAL_CATEGORIES.find((c) => c.id === article.category);
          return (
            <Link key={article.slug} href={`/journal/${article.slug}`} className="group flex flex-col">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-linen">
                <Img
                  src={lipePhoto(article.image)}
                  alt={l(article.title)}
                  className="h-full w-full transition duration-700 group-hover:scale-105"
                />
              </div>
              <div className="mt-4 flex flex-1 flex-col">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
                  <span>{catObj ? l(catObj.label) : article.category}</span>
                  <span className="text-neutral-300">·</span>
                  <span className="font-medium normal-case tracking-normal text-neutral-500">{readTime(article.readMin, lang)}</span>
                </div>
                <h3 className="mt-2 text-lg font-bold leading-snug text-neutral-900 group-hover:text-brand-700">
                  {keepWords(l(article.title))}
                </h3>
                <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-neutral-600">{l(article.excerpt)}</p>
                <div className="mt-auto pt-4 text-xs text-neutral-400">
                  {authorName(lang)} · {fmtDate(article.publishedAt, lang)}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
