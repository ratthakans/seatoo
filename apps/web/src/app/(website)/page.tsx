import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, BellRing, Check, Hotel, Plane, ShieldCheck, UserRound } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { thb } from "@seatoo/domain/format";
import { today } from "@seatoo/server/db";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { Img } from "@/components/shared/ui";
import { HomeBookingBar } from "@/components/booking/home-booking-bar";
import { HomeFaq } from "@/components/website/home-faq";
import { HOME_FAQS } from "@/components/website/home-faq-data";
import { JsonLd } from "@/components/website/json-ld";
import { IslandTopics, SeaCategoryNav } from "@/components/website/sea-sections";
import { siteUrl } from "@/components/website/seo";
import { faqLd, organizationLd, transferOfferLd } from "@/components/website/structured-data";
import { type Feature, FeatureCards, PhotoSectionHead, RouteLegs } from "@/components/website/home-sections";
import { MarketplaceExplorer } from "@/components/website/marketplace-explorer";
import { keepWords } from "@/components/website/keep-words";
import { CtaLink, Kicker, PRODUCT } from "@/components/website/marketing";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  const title = t("SEATOO — ไปทะเล ไม่ต้องคิดเอง · หาดใหญ่ → ปากบารา → เกาะหลีเป๊ะ", "SEATOO — The sea, sorted · Hat Yai → Pak Bara → Koh Lipe");
  const description = t(
    `รถตู้ Gate 4 Auto-Dispatch และสปีดโบ๊ทจากสนามบินหาดใหญ่ ผ่านท่าเรือปากบารา (SEATOO Pier Host) ถึงหน้าหาดเกาะหลีเป๊ะ ${thb(PRODUCT.priceThb)} ต่อคน ไป–กลับ จ่ายจบ 100% Cashless พร้อม Arrival Guarantee`,
    `Gate 4 Auto-Dispatch van and speedboat from Hat Yai airport via Pak Bara pier (SEATOO Pier Host) to Koh Lipe — ${thb(PRODUCT.priceThb)} per person, round trip, 100% cashless with Seamless Arrival Guarantee.`,
  );
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: siteUrl() },
    openGraph: { type: "website", url: siteUrl(), title, description, images: [`${siteUrl()}/images/hero-lipe.jpg`] },
  };
}

export default async function HomePage() {
  const { lang, t } = await getT();

  const pillars: Feature[] = [
    {
      icon: Plane,
      kicker: "01 · LIVE FLIGHT TRACKING",
      title: t("เราติดตามเที่ยวบินของคุณ", "We watch your flight"),
      desc: t(
        "ระบบติดตามเที่ยวบินขาเข้าหาดใหญ่ตั้งแต่ก่อนออกเดินทาง ถ้าล่าช้า เราจัดรอบใหม่ให้ก่อนคุณลงจอด",
        "We track your inbound HDY flight from departure. If it slips, we re-plan your van and boat before you land.",
      ),
    },
    {
      icon: UserRound,
      kicker: "02 · AUTO-DISPATCH & PIER HOST",
      title: t("Gate 4 อัตโนมัติ + Host ที่ท่าเรือ", "Auto-Dispatch at Gate 4 + Pier Host"),
      desc: t(
        "ส่งชื่อคนขับ ทะเบียนรถ และจุดนัด Gate 4 ทาง WhatsApp อัตโนมัติ พร้อม SEATOO Host ต้อนรับและออกบอร์ดดิ้งพาสที่ท่าเรือปากบารา (Counter B)",
        "Driver name, van plate and Gate 4 pin sent automatically on WhatsApp, with our SEATOO Host welcoming you at Pak Bara pier (Counter B).",
      ),
    },
    {
      icon: BellRing,
      kicker: "03 · ARRIVAL SYNC",
      title: t("รีสอร์ตรู้ก่อนคุณถึง", "Your resort knows you're coming"),
      desc: t(
        `ประมาณ ${PRODUCT.arrivalSyncMinutes} นาทีก่อนถึง เราแจ้งฟร้อนท์รีสอร์ตแบบเรียลไทม์ ห้องพร้อม เครื่องดื่มต้อนรับพร้อม`,
        `About ${PRODUCT.arrivalSyncMinutes} minutes out, we ping your resort's front desk in real time so they're ready when you walk in.`,
      ),
    },
    {
      icon: ShieldCheck,
      kicker: "04 · SEAMLESS ARRIVAL GUARANTEE",
      title: t("เครื่องดีเลย์ เราดูแลต่อ", "Delayed flight? We've got it"),
      desc: t(
        "เที่ยวบินที่เข้าเงื่อนไขล่าช้าจนตกเรือ เราเลื่อนรอบให้ฟรี หรือจัดเรือเช้าวันถัดไปพร้อมที่พักใกล้ท่าเรือ",
        "If an eligible flight is delayed and you miss the boat, we rebook you free — or arrange the next-morning boat plus a night near the pier.",
      ),
    },
  ];

  const base = siteUrl();

  return (
    <SiteShell>
      {/* V-11: schema.org — the organisation, the ฿ transfer offer and the FAQ below. */}
      <JsonLd data={organizationLd(base, lang)} />
      <JsonLd data={transferOfferLd(base, lang)} />
      <JsonLd data={faqLd(HOME_FAQS, lang)} />

      {/* Hero — v3 composition: full-bleed photo, headline, booking bar (W-5) */}
      <section data-testid="home-hero" className="relative isolate overflow-hidden bg-brand-900">
        <Img priority src="/images/hero-lipe.jpg" alt="Koh Lipe, Andaman Sea" className="absolute inset-0 -z-10 h-full w-full" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-brand-900/90 via-brand-900/35 to-brand-900/20" />

        <div className="mx-auto flex min-h-[78vh] w-full max-w-6xl flex-col justify-end px-4 pb-10 pt-20 sm:px-6 sm:pb-14 sm:pt-28">
          <div className="max-w-3xl space-y-5 text-white">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-3.5 py-1.5 text-xs font-semibold tracking-wide backdrop-blur-md">
              {t("ตั๋วรถ–เรือ · ที่พักริมทะเล · ดำน้ำ & กิจกรรม · เกาะหลีเป๊ะ", "Transfers · Island Stays · Diving & Sea Trips · Koh Lipe")}
            </p>

            <h1 className="text-5xl font-bold tracking-[-0.03em] sm:text-7xl sm:leading-[1.02]">
              {lang === "en" ? (
                <>
                  The sea, <span className="font-editorial italic font-normal text-linen">sorted.</span>
                </>
              ) : (
                <>
                  <span className="nobr">ไปทะเล</span> <span className="nobr text-white/90">ไม่ต้องคิดเอง</span>
                </>
              )}
            </h1>
            <p className="text-xl font-semibold tracking-tight text-white/95 sm:text-2xl">
              {keepWords(
                t(
                  "รวมตั๋วรถ–เรือ ที่พักริมทะเล และทริปดำน้ำไว้ในตะกร้าเดียว จ่ายครั้งเดียวจบ",
                  "Airport transfers, coastal stays & vetted sea trips — one cart, one checkout, guaranteed.",
                ),
              )}
            </p>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:gap-8">
              <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
                {keepWords(
                  t(
                    "รถตู้ Gate 4 Auto-Dispatch, สปีดโบ๊ท และเรือหางยาว Cashless ในราคาเดียวไป–กลับ ติดตามเที่ยวบินสด มี SEATOO Host ต้อนรับที่ท่าเรือปากบารา และรับประกันการเดินทางถึงเกาะ",
                    "Gate 4 Auto-Dispatch van, speedboat and 100% cashless longtail in one round-trip price — with live flight tracking, our SEATOO Pier Host at Pak Bara, and a guarantee that you reach the island.",
                  ),
                )}
              </p>
              <div className="shrink-0">
                <p className="text-4xl font-bold tabular">{thb(PRODUCT.priceThb)}</p>
                <p className="text-sm text-white/75">
                  {t("ต่อคน ไป–กลับ", "per person, round trip")} · ≈ US${PRODUCT.priceUsdApprox}
                </p>
              </div>
            </div>
          </div>

          <HomeBookingBar minDate={today()} className="mt-8" />

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href="/explore"
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-white/35 bg-white/10 px-5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              {t("สำรวจทริปดำน้ำ · ที่พัก · ตั๋วเรือ", "Explore Sea Trips · Stays · Boats")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/planner"
              className="inline-flex items-center gap-1 text-sm font-medium text-white/90 underline decoration-white/40 underline-offset-4 transition hover:text-white hover:decoration-white"
            >
              {label("action.book_now", lang)} · {t("เช็กไฟลท์หาดใหญ่", "Check HDY flight")}
            </Link>
          </div>
        </div>
      </section>

      {/* V-11: sea-category menu (journal categories) */}
      <SeaCategoryNav lang={lang} t={t} />

      {/* Your route — the three legs as photo cards */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <PhotoSectionHead
          kicker={t("เส้นทางของคุณ", "YOUR ROUTE")}
          title={t("หนึ่งการจอง ครบทุกช่วง", "One booking covers every leg")}
          link={{ href: "/how-it-works", text: t("ดูขั้นตอนทั้งหมด", "Walk through the journey") }}
        />
        <RouteLegs t={t} />
        <p className="mt-10 text-sm text-neutral-600">
          {t(
            `รวมทุกอย่างแล้ว ยกเว้นค่าธรรมเนียมอุทยานแห่งชาติตะรุเตา (ต่างชาติ ฿${PRODUCT.parkFeeForeignThb} / คนไทย ฿${PRODUCT.parkFeeThaiThb}) ที่ชำระหน้างาน`,
            `Everything is included except the Tarutao National Park fee, paid on site (foreign visitors ฿${PRODUCT.parkFeeForeignThb} / Thai ฿${PRODUCT.parkFeeThaiThb}).`,
          )}
        </p>
      </section>

      {/* V-11: what's on the island — links into the journal categories (guides, not things we sell) */}
      <section className="border-t border-stone-hairline py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <PhotoSectionHead
            kicker={t("บนเกาะ", "ON THE ISLAND")}
            title={t("ถึงเกาะแล้ว ทำอะไรดี", "Once you're on the island")}
            lead={t(
              "อ่านก่อนไป: หาดไหนเหมาะกับคุณ ดำน้ำที่ไหน พายเรือช่วงไหนทะเลเรียบ และกินอะไรดี",
              "Read before you go: which beach suits you, where to snorkel, when the water is calm for paddling, and what to eat.",
            )}
            link={{ href: "/journal", text: t("คู่มือทั้งหมด", "All guides") }}
          />
          <IslandTopics lang={lang} t={t} />
        </div>
      </section>

      {/* SEATOO v10.1 Sea & Island Marketplace: Island-first → Transfers, Diving/Boats & Curated Stays */}
      <section className="border-y border-stone-hairline bg-linen py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <PhotoSectionHead
            kicker={t("SEATOO MARKETPLACE · ครบจบเรื่องทะเล", "SEATOO SEA & ISLAND MARKETPLACE")}
            title={t("เลือกเกาะ แล้วเลือกตั๋วรถ–เรือ ที่พัก และทริปดำน้ำได้เลย", "Pick your island — book transfers, stays & sea trips")}
            lead={t(
              "เริ่มจากเลือกเกาะที่อยากไป แล้วกรองดูตั๋วรถ–เรือสนามบิน ที่พักติดหาด หรือทริปดำน้ำ ล่องเรือหางยาวที่คัดสรรแล้ว",
              "Choose your island first to explore verified airport transfers, beachfront stays, and vetted snorkeling, diving & private boat trips.",
            )}
            link={{ href: "/explore", text: t("เปิดหน้า Marketplace เต็มรูปแบบ", "Open full Marketplace") }}
          />
          <MarketplaceExplorer lang={lang} />
          <Link
            href="/account"
            className="mt-10 inline-flex items-center gap-1 text-sm font-semibold text-neutral-900 underline-offset-4 hover:underline sm:hidden"
          >
            {t("จองแล้ว? ดูสถานะทริป", "Already booked? Check your trip")}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* Why SEATOO — four feature cards */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <PhotoSectionHead
          kicker={t("ทำไมต้อง SEATOO", "WHY SEATOO")}
          title={t("การเดินทางที่ไม่ต้องลุ้น", "Island arrival, without the guesswork")}
        />
        <FeatureCards features={pillars} />
      </section>

      {/* Guarantee teaser */}
      <section className="bg-brand-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <Kicker dark>Seamless Arrival Guarantee</Kicker>
            <h2 className="text-3xl font-bold tracking-tight">
              {keepWords(t("เครื่องดีเลย์จนตกเรือ? เราจัดการต่อให้", "Flight delayed and you miss the boat? We sort it."))}
            </h2>
            <p className="text-sm leading-relaxed text-white/80">
              {t(
                `สำหรับเที่ยวบินที่ลงจอดตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง (เช่น ${PRODUCT.exampleCutoff} สำหรับเรือ ${PRODUCT.exampleBoat}) เราเลื่อนรถ–เรือรอบถัดไปให้ฟรี หรือจัดเรือเช้าวันถัดไปพร้อมที่พักพาร์ทเนอร์ใกล้ท่าเรือ 1 คืน (ไม่เกิน ฿${PRODUCT.overnightCapThb.toLocaleString()}/ห้อง)`,
                `For flights scheduled to land by the connection cutoff shown at booking (e.g. ${PRODUCT.exampleCutoff} for the ${PRODUCT.exampleBoat} boat), we move you to the next van and boat free — or the next-morning boat plus one night at a partner stay near the pier (up to ฿${PRODUCT.overnightCapThb.toLocaleString()}/room).`,
              )}
            </p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <CtaLink href="/guarantee">{t("อ่านเงื่อนไขแบบเข้าใจง่าย", "Read it in plain language")}</CtaLink>
          </div>
        </div>
      </section>

      {/* For resorts — photo-backed card */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="relative isolate overflow-hidden rounded-3xl bg-brand-900 text-white">
          <Img src="/images/stay-idyllic.jpg" alt="" className="absolute inset-0 -z-10 h-full w-full" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-brand-900/95 via-brand-900/80 to-brand-900/40" />
          <div className="grid gap-10 p-6 sm:p-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <Kicker dark>{t("สำหรับรีสอร์ต", "FOR RESORTS")}</Kicker>
              <h2 className="mt-2 text-3xl font-bold tracking-tight">{keepWords(t("ให้แขกมาถึงแบบอารมณ์ดี", "Guests who arrive happy"))}</h2>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-white/80">
                {keepWords(
                  t(
                    "รีสอร์ตบูติกบนเกาะหลีเป๊ะ: ฝังลิงก์ SEATOO ในอีเมลยืนยัน แขกจองและจ่ายกับเราโดยตรง",
                    "Boutique resorts on Koh Lipe: add the SEATOO link to your confirmation email and guests book and pay us directly.",
                  ),
                )}
              </p>
              <ul className="mt-6 grid gap-3 text-sm leading-relaxed text-white/90 sm:grid-cols-2">
                {[
                  t("ไม่มีงานเพิ่ม: ทีมไม่ต้องรับเงิน ไม่ต้องประสานรถ–เรือ", "Zero admin: no payments to take, no van or boat to arrange"),
                  t(
                    `Arrival Sync: ฟร้อนท์รู้ประมาณ ${PRODUCT.arrivalSyncMinutes} นาทีก่อนแขกถึง`,
                    `Arrival Sync: your front desk hears about ${PRODUCT.arrivalSyncMinutes} minutes before guests arrive`,
                  ),
                  t(
                    "Gate 4 Auto-Dispatch ส่งข้อมูลรถตู้ถึงแขกอัตโนมัติ + Pier Host ดูแลที่ท่าเรือปากบารา",
                    "Gate 4 Auto-Dispatch van tracking + SEATOO Pier Host welcoming guests at Pak Bara pier",
                  ),
                  t(
                    "Seamless Arrival Guarantee เมื่อเที่ยวบินที่เข้าเงื่อนไขล่าช้า",
                    "The Seamless Arrival Guarantee when an eligible flight is delayed",
                  ),
                ].map((x) => (
                  <li key={x} className="flex gap-3">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-brand-200" />
                    <span>{keepWords(x)}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-6 backdrop-blur-md">
                <div className="flex items-end gap-4">
                  <p className="text-5xl font-bold tabular leading-none tracking-tight">{PRODUCT.commissionPct}%</p>
                  <p className="pb-1 text-sm leading-snug text-white/80">
                    {t("คอมมิชชั่นทุกการจองผ่านลิงก์ของรีสอร์ต", "commission on every booking made through your link")}
                  </p>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <Link
                    href="/for-resorts"
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-neutral-900 transition hover:bg-white/90"
                  >
                    <Hotel className="h-4 w-4" />
                    {t("สำหรับเจ้าของรีสอร์ต", "For resort owners")}
                  </Link>
                  <Link
                    href="/register/partner"
                    className="inline-flex h-11 items-center gap-1 text-sm font-semibold text-white underline-offset-4 hover:underline"
                  >
                    {t("สมัครเป็นพาร์ทเนอร์", "Apply as a partner")}
                    <ArrowUpRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-stone-hairline bg-linen">
        <div className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
          <div className="mb-8 text-center">
            <Kicker>FAQ</Kicker>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">
              {t("คำถามที่พบบ่อย", "Frequently asked questions")}
            </h2>
          </div>
          <HomeFaq />
        </div>
      </section>
    </SiteShell>
  );
}
