import { Download } from "lucide-react";
import { colors, fonts, typeScale, type ColorName, type TypeStep } from "@seatoo/design-tokens";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { BrandMark, SeatooLogo, SeatooWordmark } from "@/components/shared/brand-logo";
import { RouteGraphic } from "@/components/shared/route-graphic";

export const dynamic = "force-dynamic";
export const metadata = { title: "Brand kit", robots: { index: false } };

/** The three mark files exported by `npm run brand` (apps/web/public/brand). */
const MARKS = [
  { surface: "light", file: "/brand/seatoo-mark.svg", bg: "bg-white", th: "พื้นสว่าง", en: "Light" },
  { surface: "dark", file: "/brand/seatoo-mark-dark.svg", bg: "bg-linen", th: "พื้นเข้ม (ไอคอนแอป)", en: "Dark (app icon)" },
  { surface: "bare", file: "/brand/seatoo-mark-bare.svg", bg: "bg-white", th: "ไม่มีพื้น", en: "Bare" },
] as const;

/** next/font/local renames families, so samples use the CSS variables layout.tsx sets for each `fonts` entry. */
const FONT_VARS: Record<keyof typeof fonts, string> = {
  sans: "var(--font-jakarta)",
  thai: "var(--font-thai)",
  display: "var(--font-serif)",
};

/**
 * D-5 · Internal brand kit: the one mark, wordmark, palette, fonts, type scale and route graphic.
 * Everything is read from @seatoo/design-tokens and components/shared — nothing typed here.
 */
export default async function BrandKitPage() {
  const { t, lang } = await getT();

  const fontUse: Record<keyof typeof fonts, string> = {
    sans: t("ตัวอักษรละติน ทุกหน้าจอ", "Latin text, every screen"),
    thai: t("ตัวอักษรไทย (ใช้ต่อจากฟอนต์ละติน)", "Thai text (sans fallback)"),
    display: t("หัวข้อบทความเท่านั้น", "Editorial headings only"),
  };

  return (
    <SiteShell>
      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        <header className="max-w-2xl space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">{t("SEATOO · ชุดแบรนด์", "SEATOO · BRAND KIT")}</p>
          <h1 className="text-3xl font-bold tracking-tight text-[var(--st-ink)] sm:text-4xl">{t("ชุดแบรนด์ SEATOO", "SEATOO brand kit")}</h1>
          <p className="text-sm text-[var(--st-muted)] sm:text-base">
            {t(
              "โลโก้ สี ฟอนต์ และขนาดตัวอักษรชุดเดียวที่ใช้ในเว็บ แอปแขก แอปพาร์ทเนอร์ และหลังบ้าน (หน้านี้ใช้ภายใน)",
              "The one logo, palette, fonts and type scale used across the website, guest app, partner app and back office (internal page).",
            )}
          </p>
        </header>

        {/* Mark */}
        <section className="space-y-4" data-testid="brand-marks">
          <h2 className="text-xl font-bold text-[var(--st-ink)]">{t("สัญลักษณ์", "Mark")}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {MARKS.map((m) => (
              <figure key={m.surface} className="overflow-hidden rounded-2xl border border-stone-hairline">
                <div className={`flex h-44 items-center justify-center ${m.bg}`}>
                  <BrandMark surface={m.surface} className="h-24 w-24" />
                </div>
                <figcaption className="flex items-center justify-between gap-2 border-t border-stone-hairline bg-white px-4 py-3 text-sm">
                  <span className="font-semibold text-[var(--st-ink)]">{lang === "th" ? m.th : m.en}</span>
                  <a href={m.file} download className="inline-flex items-center gap-1 font-semibold text-brand-700 hover:underline">
                    <Download className="h-4 w-4" aria-hidden /> SVG
                  </a>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Wordmark */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--st-ink)]">{t("ชื่อแบรนด์", "Wordmark")}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="flex flex-col items-center justify-center gap-6 rounded-2xl border border-stone-hairline bg-linen p-10">
              <SeatooWordmark className="text-5xl text-brand-800" />
              <SeatooLogo />
            </div>
            <div className="flex flex-col items-center justify-center gap-6 rounded-2xl bg-brand-900 p-10">
              <SeatooWordmark className="text-5xl text-white" />
              <span className="inline-flex items-center gap-2.5">
                <BrandMark surface="dark" className="h-9 w-9" />
                <SeatooWordmark className="text-[18px] text-white" />
              </span>
            </div>
          </div>
        </section>

        {/* Palette */}
        <section className="space-y-4" data-testid="brand-palette">
          <h2 className="text-xl font-bold text-[var(--st-ink)]">{t("สี", "Colours")}</h2>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {(Object.keys(colors) as ColorName[]).map((name) => (
              <li key={name} className="overflow-hidden rounded-xl border border-stone-hairline bg-white">
                <div className="h-16 border-b border-stone-hairline" style={{ backgroundColor: colors[name] }} />
                <div className="px-3 py-2 text-xs">
                  <p className="font-semibold text-[var(--st-ink)]">{name}</p>
                  <p className="font-mono text-[var(--st-muted)]">{colors[name]}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Fonts */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--st-ink)]">{t("ฟอนต์", "Fonts")}</h2>
          <div className="grid gap-4 md:grid-cols-3">
            {(Object.keys(fonts) as (keyof typeof fonts)[]).map((key) => (
              <div key={key} className="rounded-2xl border border-stone-hairline bg-white p-6">
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">{key}</p>
                <p className="mt-1 font-semibold text-[var(--st-ink)]">{fonts[key]}</p>
                <p className="text-xs text-[var(--st-muted)]">{fontUse[key]}</p>
                <div className="mt-4 space-y-1 text-2xl text-[var(--st-ink)]" style={{ fontFamily: FONT_VARS[key] }}>
                  <p>ถึงเกาะหลีเป๊ะ ทันเรือ</p>
                  <p>Land, ride, sail.</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Type scale */}
        <section className="space-y-4" data-testid="brand-type-scale">
          <h2 className="text-xl font-bold text-[var(--st-ink)]">{t("ขนาดตัวอักษร", "Type scale")}</h2>
          <ul className="divide-y divide-stone-hairline rounded-2xl border border-stone-hairline bg-white">
            {(Object.keys(typeScale) as TypeStep[]).map((step) => {
              const [size, leading] = typeScale[step];
              return (
                <li key={step} className="flex items-baseline gap-4 overflow-hidden px-5 py-3">
                  <span className="w-28 shrink-0 font-mono text-xs text-[var(--st-muted)]">
                    {step} · {size}/{leading}
                  </span>
                  <span className="truncate text-[var(--st-ink)]" style={{ fontSize: size, lineHeight: `${leading}px` }}>
                    {t("ทันเรือหลีเป๊ะ", "Make the Lipe boat")}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Route graphic */}
        <section className="space-y-4">
          <h2 className="text-xl font-bold text-[var(--st-ink)]">{t("กราฟิกเส้นทาง", "Route graphic")}</h2>
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-stone-hairline bg-white px-6 pb-6 pt-10">
              <RouteGraphic lang={lang} tone="dark" />
            </div>
            <div className="rounded-2xl bg-brand-900 px-6 pb-6 pt-10">
              <RouteGraphic lang={lang} tone="light" />
            </div>
          </div>
        </section>
      </div>
    </SiteShell>
  );
}
