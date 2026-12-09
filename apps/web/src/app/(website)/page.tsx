import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, MessageCircle, Plane, ShieldCheck, Ship, Umbrella } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { loc, thb } from "@seatoo/domain/format";
import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { Img, IslandCard, SectionHeader } from "@/components/shared/ui";
import { SECTION_Y, TYPE } from "@/components/shared/type-scale";
import { HeroIslandPicker } from "@/components/website/hero-island-picker";
import { HomeFaq } from "@/components/website/home-faq";
import { HOME_FAQ_SHORT } from "@/components/website/home-faq-data";
import { airportLine, homeIslands, islandHref, islandPhoto, LIVE_OFFERS } from "@/components/website/islands";
import { JsonLd } from "@/components/website/json-ld";
import { siteUrl } from "@/components/website/seo";
import { faqLd, organizationLd, transferOfferLd } from "@/components/website/structured-data";

export const dynamic = "force-dynamic";

const LIPE = LIVE_OFFERS.lipe!;

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const title = t(
    "SEATOO — ไปทะเล ไม่ต้องคิดเอง · ลงเครื่องแล้วถึงเกาะ ในตั๋วเดียว",
    "SEATOO — The sea, sorted · Land, and we get you to the island",
  );
  const description = t(
    `เลือกเกาะ แล้วเราพาคุณจากสนามบินถึงเกาะในตั๋วเดียว เปิดจองแล้ว: หาดใหญ่ → เกาะหลีเป๊ะ ${thb(LIPE.priceThb)} ต่อคน ไป–กลับ เกาะอื่นเร็วๆ นี้`,
    `Pick an island and we get you from the airport to it on one ticket. Bookable now: Hat Yai → Koh Lipe, ${thb(LIPE.priceThb)} per person round trip. More islands soon.`,
  );
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: siteUrl() },
    openGraph: { type: "website", url: siteUrl(), title, description, images: [`${siteUrl()}/images/hero-lipe.jpg`] },
  };
}

/** W-3: home in five sections — hero with island picker · islands · how it works · guarantee · short FAQ. */
export default async function HomePage() {
  const { lang, t } = await getT();
  const base = siteUrl();
  const islands = homeIslands();

  const steps = [
    {
      icon: Plane,
      title: t("ลงเครื่อง", "Land"),
      body: t("บอกเที่ยวบินตอนจอง เราเช็กให้ว่าทันเรือรอบไหน", "Tell us your flight when you book. We check which boat it makes."),
    },
    {
      icon: Ship,
      title: t("รถ + เรือ", "Van + boat"),
      body: t("รถรับที่สนามบิน ต่อเรือไปเกาะ ใช้ตั๋วเดียวตลอดทาง", "A van from the airport, then the boat. One ticket all the way."),
    },
    {
      icon: Umbrella,
      title: t("ถึงหาด", "Beach"),
      body: t(
        "เรือหางยาวส่งถึงหาดที่คุณพัก ทีม SEATOO อัปเดตคุณทาง WhatsApp",
        "A longtail takes you to your beach, and the SEATOO team keeps you posted on WhatsApp.",
      ),
    },
  ];

  return (
    <SiteShell>
      <JsonLd data={organizationLd(base, lang)} />
      <JsonLd data={transferOfferLd(base, lang)} />
      <JsonLd data={faqLd(HOME_FAQ_SHORT, lang)} />

      {/* 1. Hero */}
      <section data-testid="home-hero" className="relative isolate overflow-hidden bg-brand-900">
        <Img
          priority
          src="/images/hero-lipe.jpg"
          alt={t("เกาะหลีเป๊ะ ทะเลอันดามัน", "Koh Lipe, Andaman Sea")}
          className="absolute inset-0 -z-10 h-full w-full"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900/90 via-brand-900/40 to-brand-900/20" />
        <div className="mx-auto flex min-h-[560px] max-w-6xl flex-col justify-end px-4 pb-12 pt-24 sm:px-6">
          <div className="max-w-3xl text-white">
            <h1 className={TYPE.display}>
              {lang === "en" ? (
                <>
                  The sea, <span className="font-editorial font-normal italic">sorted.</span>
                </>
              ) : (
                <>
                  <span className="nobr">ไปทะเล</span> <span className="nobr">ไม่ต้องคิดเอง</span>
                </>
              )}
            </h1>
            <p className={`mt-4 ${TYPE.h2} font-semibold text-white/95`}>
              {t("ลงเครื่องแล้วถึงเกาะ ในตั๋วเดียว", "Land, and we get you to the island — one ticket.")}
            </p>
          </div>
          <HeroIslandPicker minDate={today()} className="mt-6 max-w-4xl" />
          <p className="mt-4 text-sm text-white/85" data-testid="home-live-line">
            {t(
              `เปิดจองแล้ว: หาดใหญ่ → เกาะหลีเป๊ะ ${thb(LIPE.priceThb)} ต่อคน ไป–กลับ · เกาะอื่นเร็วๆ นี้`,
              `Bookable now: Hat Yai → Koh Lipe, ${thb(LIPE.priceThb)} per person round trip · more islands soon`,
            )}
          </p>
        </div>
      </section>

      {/* 2. Islands */}
      <section data-testid="home-islands" className={`mx-auto max-w-6xl px-4 sm:px-6 ${SECTION_Y}`}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SectionHeader
            title={t("จะไปเกาะไหน", "Where to?")}
            sub={t(
              "หลีเป๊ะจองได้วันนี้ เกาะอื่นลงชื่อรอได้ที่หน้าเกาะ",
              "Koh Lipe is bookable today. For other islands, join the list on the island's page.",
            )}
          />
          <Link href="/islands" className="mb-6 inline-flex items-center gap-1 text-sm font-semibold text-brand-800 hover:underline">
            {t("ดูเกาะทั้งหมด", "All islands")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
        <ul className="grid grid-cols-2 gap-4 sm:gap-6 lg:grid-cols-4">
          {islands.map((r) => (
            <li key={r.id} className="min-w-0">
              <IslandCard
                id={r.id}
                href={islandHref(r.id)}
                name={loc(r.island, lang)}
                sub={airportLine(r, lang)}
                status={r.status}
                lang={lang}
                image={islandPhoto(r.id)}
                className="h-full"
              />
            </li>
          ))}
        </ul>
      </section>

      {/* 3. How it works */}
      <section data-testid="home-how" className="border-y border-stone-hairline bg-linen">
        <div className={`mx-auto max-w-6xl px-4 sm:px-6 ${SECTION_Y}`}>
          <SectionHeader
            title={t("ใช้งานยังไง", "How it works")}
            sub={t("3 ขั้น จากสนามบินถึงหาด", "Three steps from the airport to the beach")}
          />
          <ol className="grid gap-6 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="rounded-2xl bg-white p-6 shadow-card">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                  <s.icon className="h-5 w-5" aria-hidden />
                </span>
                <p className="mt-4 font-semibold text-slate-900">
                  <span className="tabular text-brand-600">{i + 1}.</span> {s.title}
                </p>
                <p className="mt-2 text-sm text-slate-600">{s.body}</p>
              </li>
            ))}
          </ol>
          <Link href="/how-it-works" className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-brand-800 hover:underline">
            {t("ดูขั้นตอนทั้งหมด", "The full journey")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>

      {/* 4. Guarantee */}
      <section data-testid="home-guarantee" className={`mx-auto max-w-6xl px-4 sm:px-6 ${SECTION_Y}`}>
        <div className="flex flex-col gap-6 rounded-2xl bg-brand-800 p-6 text-white sm:flex-row sm:items-center sm:justify-between sm:p-12">
          <div className="max-w-2xl">
            <p className="flex items-center gap-2 text-sm font-semibold text-brand-200">
              <ShieldCheck className="h-4 w-4" aria-hidden />
              {label("guarantee.name", lang)}
            </p>
            <h2 className={`${TYPE.h2} mt-2`}>{t("เครื่องดีเลย์ เราเลื่อนรอบให้", "Flight delayed? We move you to the next boat.")}</h2>
            <p className="mt-2 text-sm text-white/80">
              {t(
                "เส้นทางหาดใหญ่ → เกาะหลีเป๊ะ: ถ้าเที่ยวบินที่เข้าเงื่อนไขดีเลย์จนตกเรือ เราย้ายคุณไปรถ–เรือรอบถัดไปฟรี หรือจองเรือเช้าวันถัดไปให้ พร้อมจัดหาหรือคืนค่าที่พัก 1 คืนใกล้ท่าเรือ",
                "Hat Yai → Koh Lipe: if an eligible flight is delayed and you miss the boat, we move you to the next van and boat for free, or book the next-morning boat and arrange or reimburse one night near the pier.",
              )}
            </p>
          </div>
          <Link
            href="/guarantee"
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl border border-white/40 px-6 text-sm font-semibold text-white transition hover:bg-white/10"
          >
            {t("อ่านเงื่อนไข", "Read the terms")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </div>
      </section>

      {/* 5. Short FAQ + WhatsApp */}
      <section data-testid="home-faq" className="border-t border-stone-hairline bg-linen">
        <div className={`mx-auto max-w-3xl px-4 sm:px-6 ${SECTION_Y}`}>
          <SectionHeader title={t("คำถามที่พบบ่อย", "Questions")} center />
          <HomeFaq items={HOME_FAQ_SHORT} />
          <div className="mt-6 text-center">
            <p className="text-sm text-slate-600">{t("มีคำถามอื่น?", "Something else?")}</p>
            <a
              href={SUPPORT_WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="home-whatsapp"
              className="mt-2 inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition hover:bg-white/70"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              {label("action.ask_whatsapp", lang)}
            </a>
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
