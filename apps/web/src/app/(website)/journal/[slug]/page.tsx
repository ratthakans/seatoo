import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, Clock, Sparkles } from "lucide-react";
import { JOURNAL_ARTICLES, JOURNAL_CATEGORIES, findArticle } from "@seatoo/domain/journal";
import { fmtDate, loc } from "@seatoo/domain/format";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { Button, Img } from "@/components/shared/ui";

export default async function JournalArticlePage(props: { params: Promise<{ slug: string }> }) {
  const { slug } = await props.params;
  const article = findArticle(slug);
  if (!article) notFound();

  const { lang, t } = await getT();
  const cat = JOURNAL_CATEGORIES.find((c) => c.id === article.category);
  const related = JOURNAL_ARTICLES.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <SiteShell>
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
            {loc(article.title, lang)}
          </h1>
          <p className="text-base leading-relaxed text-neutral-600 sm:text-lg">
            {loc(article.excerpt, lang)}
          </p>
          <div className="pt-1 text-xs text-neutral-400">
            {article.author} · {fmtDate(article.publishedAt, lang, { year: true })}
          </div>
        </header>

        <div className="mt-8 aspect-[16/9] overflow-hidden rounded-3xl bg-[#f8f6f1]">
          <Img src={article.image} alt={loc(article.title, lang)} className="h-full w-full" />
        </div>

        {/* Body */}
        <div className="mt-10 space-y-8">
          {article.sections.map((sec, idx) => (
            <section key={idx} className="space-y-3">
              <h2 className="text-xl font-bold tracking-tight text-neutral-900">
                {loc(sec.heading, lang)}
              </h2>
              <p className="text-base leading-[1.8] text-neutral-700">{loc(sec.body, lang)}</p>
            </section>
          ))}

          {/* Contextual Shoppable Card — Seamless Jump to Booking */}
          <div className="my-10 rounded-3xl border border-[#e7e2d8] bg-[#f8f6f1] p-6 sm:p-7">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-brand-700">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{loc(article.embed.badge, lang)}</span>
                </div>
                <h3 className="text-lg font-bold text-neutral-900">{loc(article.embed.title, lang)}</h3>
                <p className="text-sm text-neutral-600">{loc(article.embed.subtitle, lang)}</p>
              </div>
              <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                {article.embed.priceHint && (
                  <span className="text-lg font-bold text-neutral-900 tabular">{article.embed.priceHint}</span>
                )}
                <Button href={article.embed.target} variant="accent" className="rounded-full">
                  {loc(article.embed.cta, lang)}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        </div>
      </article>

      {/* Related Stories */}
      <section className="border-t border-[#e7e2d8] bg-[#f8f6f1] py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="mb-8 text-2xl font-bold tracking-tight text-neutral-900">
            {t("บทความที่น่าสนใจต่อ", "Continue reading")}
          </h2>
          <div className="grid gap-6 sm:grid-cols-3">
            {related.map((r) => (
              <Link key={r.slug} href={`/journal/${r.slug}`} className="group block">
                <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-neutral-200">
                  <Img src={r.image} alt={loc(r.title, lang)} className="h-full w-full transition duration-500 group-hover:scale-105" />
                </div>
                <h3 className="mt-3 text-base font-semibold leading-snug text-neutral-900 group-hover:text-brand-700">
                  {loc(r.title, lang)}
                </h3>
                <p className="mt-1 text-xs text-neutral-500">{r.readMin} {t("นาที", "min read")}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
