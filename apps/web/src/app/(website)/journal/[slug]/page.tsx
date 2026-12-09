import { label } from "@seatoo/design-tokens";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Sparkles } from "lucide-react";
import { JOURNAL_ARTICLES, JOURNAL_CATEGORIES, findArticle } from "@seatoo/domain/journal";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { fmtDate, loc, thb } from "@seatoo/domain/format";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { keepWords } from "@/components/website/keep-words";
import { Button, Img } from "@/components/shared/ui";
import { JsonLd } from "@/components/website/json-ld";
import { SeaCategoryNav } from "@/components/website/sea-sections";
import { lipePhoto } from "@/components/website/island-status";
import { siteUrl } from "@/components/website/seo";
import { articleLd } from "@/components/website/structured-data";

export async function generateMetadata(props: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await props.params;
  const article = findArticle(slug);
  if (!article) return { title: "Journal" };
  const { lang } = await getT();
  const url = `${siteUrl()}/journal/${encodeURIComponent(article.slug)}`;
  return {
    title: loc(article.title, lang),
    description: loc(article.excerpt, lang),
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: loc(article.title, lang),
      description: loc(article.excerpt, lang),
      images: [`${siteUrl()}${lipePhoto(article.image)}`],
      publishedTime: article.publishedAt,
    },
  };
}

export default async function JournalArticlePage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const article = findArticle(slug);
  if (!article) notFound();

  const { lang, t } = await getT();
  const cat = JOURNAL_CATEGORIES.find((c) => c.id === article.category);
  const related = JOURNAL_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <SiteShell>
      <JsonLd data={articleLd(article, siteUrl(), lang)} />
      <SeaCategoryNav lang={lang} t={t} current={article.category} />
      <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <Link
          href="/journal"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-neutral-500 transition hover:text-neutral-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t("กลับไปหน้า Seatoo Journal", "Back to Seatoo Journal")}
        </Link>

        <header className="mt-6 space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
            <span>{cat ? loc(cat.label, lang) : article.category}</span>
            <span className="text-neutral-300">·</span>
            <span className="inline-flex items-center gap-1 font-medium normal-case tracking-normal text-neutral-500">
              <Clock className="h-3.5 w-3.5" /> {article.readMin} {t("นาทีในการอ่าน", "min read")}
            </span>
          </div>
          <h1 className="text-3xl font-bold leading-tight tracking-[-0.025em] text-neutral-900 sm:text-4xl">
            {keepWords(loc(article.title, lang))}
          </h1>
          <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">{loc(article.excerpt, lang)}</p>
          <div className="pt-1 text-xs text-neutral-400">
            {article.author} · {fmtDate(article.publishedAt, lang, { year: true })}
          </div>
        </header>

        <div className="mt-8 aspect-[16/9] overflow-hidden rounded-3xl bg-linen">
          <Img priority src={lipePhoto(article.image)} alt={loc(article.title, lang)} className="h-full w-full" />
        </div>

        {/* Body */}
        <div className="mt-10 space-y-8">
          {article.sections.map((sec, idx) => (
            <section key={idx} className="space-y-3">
              <h2 className="text-xl font-bold tracking-tight text-neutral-900">{keepWords(loc(sec.heading, lang))}</h2>
              <p className="text-base leading-[1.8] text-neutral-700">{loc(sec.body, lang)}</p>
            </section>
          ))}

          {/* W-4: the article's legacy embed pointed at the old multi-product search/cart.
              Every article now leads to the one v7.1 product: check your flight, then book via your resort. */}
          <div className="my-10 rounded-3xl border border-stone-hairline bg-linen p-6 sm:p-7">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{label("guarantee.name", lang)}</span>
                </div>
                <h3 className="text-lg font-bold text-neutral-900">
                  {keepWords(t("สนามบินหาดใหญ่ → ปากบารา → เกาะหลีเป๊ะ", "Hat Yai airport → Pak Bara → Koh Lipe"))}
                </h3>
                <p className="text-sm text-neutral-600">
                  {t(
                    "รถตู้จาก Gate 4 + สปีดโบ๊ท + เรือหางยาวหน้าโป๊ะ ไป–กลับ พร้อม Pier Host ที่ท่าเรือปากบารา",
                    "Van from Gate 4 + speedboat + pontoon longtail, round trip, with our Pak Bara Pier Host",
                  )}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                <span className="text-lg font-bold text-neutral-900 tabular">
                  {thb(CONCIERGE.pricePerPerson)} <span className="text-xs font-normal text-neutral-500">{t("ต่อคน", "per person")}</span>
                </span>
                <Button href="/planner" variant="accent" className="whitespace-nowrap rounded-full">
                  {t("เช็กเที่ยวบินแล้วจอง", "Check your flight & book")}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Related Stories */}
      <section className="border-t border-stone-hairline bg-linen py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="mb-8 text-2xl font-bold tracking-tight text-neutral-900">{t("บทความที่น่าสนใจต่อ", "Continue reading")}</h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {related.map((r) => (
              <Link key={r.slug} href={`/journal/${r.slug}`} className="group block">
                <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-neutral-200">
                  <Img
                    src={lipePhoto(r.image)}
                    alt={loc(r.title, lang)}
                    className="h-full w-full transition duration-500 group-hover:scale-105"
                  />
                </div>
                <h3 className="mt-3 text-base font-semibold leading-snug text-neutral-900 group-hover:text-brand-700">
                  {keepWords(loc(r.title, lang))}
                </h3>
                <p className="mt-1 text-xs text-neutral-500">
                  {r.readMin} {t("นาที", "min read")}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
