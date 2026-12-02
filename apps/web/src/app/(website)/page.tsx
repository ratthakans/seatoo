import Link from "next/link";
import { ArrowUpRight, Clock, QrCode, Ship, Users, Waves, Zap } from "lucide-react";
import { DESTINATIONS, EXPERIENCES, STAYS } from "@seatoo/domain/catalog";
import { JOURNAL_ARTICLES } from "@seatoo/domain/journal";
import { readDb } from "@seatoo/server/db";
import { loc, thb } from "@seatoo/domain/format";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { SearchBar } from "@/components/shared/search-bar";
import { HomeFaq } from "@/components/website/home-faq";
import { Img, Rating } from "@/components/shared/ui";

export const dynamic = "force-dynamic";

const REVIEWS = [
  {
    name: "พิมพ์ชนก ว.",
    trip: { th: "หาดใหญ่ → เกาะหลีเป๊ะ", en: "Hat Yai → Koh Lipe" },
    text: {
      th: "ลงเครื่องแล้วขึ้นรถตู้ได้เลย ถึงปากบาราสแกน QR ใบเดียวไม่ต้องต่อคิวแลกตั๋ว เรือหางยาวส่งถึงหน้ารีสอร์ทเลย สะดวกมาก",
      en: "Stepped straight off our flight into the van, scanned one QR at Pak Bara with zero queue, and landed right on our resort beach.",
    },
    rating: 5,
  },
  {
    name: "Liam O'Connor",
    trip: { th: "ล่องเรือคาตามารัน (หาร 6 คน)", en: "Sunset Catamaran (6-way split)" },
    text: {
      th: "ใช้ลิงก์หารค่าเรือกับเพื่อน 6 คน ไม่ต้องมานั่งเก็บเงินทีหลัง ตกคนละสองพันกว่าบาท คุ้มมาก",
      en: "Used the split link for our group of six — everyone paid their own share in seconds. Best sunset of our Thailand trip.",
    },
    rating: 5,
  },
  {
    name: "ธนกร ศ.",
    trip: { th: "เช่าอุปกรณ์ดำน้ำ + เหมาเรือ", en: "Snorkel gear + Private longtail" },
    text: {
      th: "ไม่ต้องแบกฟินกับหน้ากากมาจากกรุงเทพฯ อุปกรณ์ซีลถุงมาพร้อมเรือหางยาวสะอาดมาก กัปตันพาหลบคนได้ทุกจุด",
      en: "Didn't have to pack fins from Bangkok. Sanitised gear arrived sealed on our longtail and our captain timed every reef to avoid crowds.",
    },
    rating: 4.9,
  },
];

export default async function HomePage() {
  const { lang, t } = await getT();
  const advisory = readDb().advisories.find((a) => a.destination === "koh-lipe");

  return (
    <SiteShell>
      {/* Editorial Full-Bleed Hero */}
      <section className="relative flex min-h-[72vh] flex-col justify-end overflow-hidden bg-brand-900">
        <Img
          src="/images/hero-lipe.jpg"
          alt="Koh Lipe Andaman Sea"
          className="absolute inset-0 h-full w-full"
        />
        {/* Light editorial vignette — lets the turquoise sea breathe naturally */}
        <div className="absolute inset-0 bg-gradient-to-t from-[#041d2c]/85 via-[#041d2c]/25 to-[#041d2c]/15" />

        <div className="relative mx-auto w-full max-w-6xl px-4 pb-12 pt-20 sm:px-6 sm:pb-16">
          <div className="max-w-3xl space-y-5 text-white">
            {advisory && (
              <Link
                href="/destinations/koh-lipe"
                className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-3.5 py-1.5 text-xs font-medium text-white backdrop-blur-md transition hover:bg-black/35"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    advisory.level === "calm"
                      ? "bg-emerald-400"
                      : advisory.level === "moderate"
                      ? "bg-amber-400"
                      : "bg-red-400"
                  }`}
                />
                <Waves className="h-3.5 w-3.5 text-white/80" />
                <span>
                  {t("เกาะหลีเป๊ะวันนี้", "Koh Lipe sea report")}: {loc(advisory.note, lang)} ({advisory.wave})
                </span>
              </Link>
            )}

            <h1 className="text-4xl font-bold tracking-[-0.03em] sm:text-6xl sm:leading-[1.06]">
              {lang === "en" ? (
                <>
                  Door to beach,{" "}
                  <span className="font-editorial italic font-normal text-[#f8f6f1]">on one ticket.</span>
                </>
              ) : (
                <>
                  เดินทางถึงหน้าหาด
                  <br />
                  <span className="text-white/90">ในบัตรผ่านใบเดียว</span>
                </>
              )}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {t(
                "รถรับส่งสนามบิน สปีดโบ๊ท เรือหางยาวถึงหน้าหาด ที่พัก และทริปดำน้ำ ซิงค์เวลาตามเที่ยวบินโดยไม่ต้องต่อคิวแลกตั๋ว",
                "Airport vans, speedboats, beachfront longtails, stays and local sea trips — timed to your flight with single-QR pier fast-track."
              )}
            </p>
          </div>

          <div className="mt-9">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Editorial Promise Strip (Warm Alabaster) */}
      <section className="border-b border-[#e7e2d8] bg-[#f8f6f1]">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 sm:grid-cols-3 sm:px-6">
          {[
            {
              icon: Clock,
              kicker: "01 · FLIGHT-SYNCED",
              title: t("ต่อรถ-เรือพอดีตามเที่ยวบิน", "Timed to your landing"),
              desc: t(
                "จับคู่รอบรถตู้และสปีดโบ๊ทอัตโนมัติ พร้อมขยับรอบให้ทันทีเมื่อเที่ยวบินล่าช้า",
                "Vans and boats matched to your flight, with automatic rebooking if you're delayed."
              ),
            },
            {
              icon: QrCode,
              kicker: "02 · 1-QR FAST-TRACK",
              title: t("สแกนใบเดียวผ่านท่าเรือทันที", "Zero queues at the pier"),
              desc: t(
                "รวมค่าเข้าท่าเรือ ค่าโป๊ะ และค่าอุทยานฯ ไว้ล่วงหน้า ไม่ต้องพกเงินสดยิบย่อย",
                "Pier, pontoon and national park fees pre-cleared on a single offline-ready QR."
              ),
            },
            {
              icon: Ship,
              kicker: "03 · BOAT-TO-BEACHFRONT",
              title: t("ส่งตรงถึงหน้าหาดรีสอร์ท", "Direct to your resort sand"),
              desc: t(
                "เรือหางยาวรับต่อจากโป๊ะพร้อมกระเป๋าและอุปกรณ์เช่าซีลฆ่าเชื้อถึงหน้าหาด",
                "Longtail meets you at the pontoon with bags and sanitised gear straight to the beach."
              ),
            },
          ].map((v) => {
            const Icon = v.icon;
            return (
              <div key={v.kicker} className="space-y-2.5">
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-brand-700">
                  <Icon className="h-4 w-4" />
                  <span>{v.kicker}</span>
                </div>
                <h2 className="text-base font-bold tracking-tight text-neutral-900">{v.title}</h2>
                <p className="text-sm leading-relaxed text-neutral-600">{v.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Destinations — Frameless Editorial Grid */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">
              {t("เส้นทางทะเลใต้", "ANDAMAN & GULF ROUTES")}
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">
              {t("ปลายทางยอดนิยม", "Island destinations")}
            </h2>
          </div>
          <Link
            href="/search"
            className="hidden items-center gap-1 text-sm font-semibold text-neutral-900 underline-offset-4 hover:underline sm:inline-flex"
          >
            {t("ค้นหาทุกเส้นทาง", "Search all routes")}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
          {DESTINATIONS.map((d) => (
            <Link key={d.slug} href={`/destinations/${d.slug}`} className="group block">
              <div className="relative aspect-[3/4] overflow-hidden rounded-2xl bg-[#f8f6f1]">
                <Img
                  src={d.image}
                  alt={loc(d.name, lang)}
                  className="h-full w-full transition duration-700 ease-out group-hover:scale-105"
                />
                <div className="absolute left-3 top-3">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
                      d.status === "live"
                        ? "bg-white/90 text-neutral-900"
                        : "bg-black/45 text-white"
                    }`}
                  >
                    {d.status === "live" && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />}
                    {d.status === "live" ? t("เปิดจอง", "Available") : t("เร็วๆ นี้", "Soon")}
                  </span>
                </div>
              </div>
              <div className="mt-3 space-y-0.5">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-base font-semibold text-neutral-900 group-hover:text-brand-700">
                    {loc(d.name, lang)}
                  </h3>
                  <span className="text-xs text-neutral-500">{loc(d.province, lang)}</span>
                </div>
                <p className="text-xs text-neutral-500 tabular">
                  {t("เริ่มต้น", "From")} <span className="font-semibold text-neutral-800">{thb(d.startingPrice)}</span>
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Experiences — Frameless Photography on Warm Alabaster */}
      <section className="border-y border-[#e7e2d8] bg-[#f8f6f1] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">
                {t("กัปตันท้องถิ่น & หารค่าเรือ", "LOCAL CAPTAINS · SPLITTABLE")}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">
                {t("ทริปและกิจกรรมบนเกาะหลีเป๊ะ", "Curated sea experiences")}
              </h2>
            </div>
            <Link
              href="/destinations/koh-lipe"
              className="hidden items-center gap-1 text-sm font-semibold text-neutral-900 underline-offset-4 hover:underline sm:inline-flex"
            >
              {t("สำรวจเกาะหลีเป๊ะ", "Explore Koh Lipe")}
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {EXPERIENCES.slice(0, 8).map((exp) => (
              <Link key={exp.slug} href={`/experiences/${exp.slug}`} className="group block">
                <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-neutral-200">
                  <Img
                    src={exp.image}
                    alt={loc(exp.title, lang)}
                    className="h-full w-full transition duration-700 ease-out group-hover:scale-105"
                  />
                  {exp.splittable && (
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-neutral-900 shadow-sm">
                      <Users className="h-3 w-3 text-brand-700" />
                      {t("หารค่าเรือได้", "Split with friends")}
                    </span>
                  )}
                </div>
                <div className="mt-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs text-neutral-500">
                    <span>{loc(exp.duration, lang)}</span>
                    <Rating value={exp.rating} reviews={exp.reviews} className="text-xs" />
                  </div>
                  <h3 className="line-clamp-2 text-base font-semibold leading-snug text-neutral-900 group-hover:text-brand-700">
                    {loc(exp.title, lang)}
                  </h3>
                  <p className="pt-1 text-sm text-neutral-600 tabular">
                    <span className="font-bold text-neutral-900">{thb(exp.price)}</span> /{" "}
                    {exp.priceUnit === "boat" ? t("ลำ", "boat") : t("ท่าน", "person")}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Beachfront Stays — Frameless Photography */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-10">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">
            {t("เรือหางยาวส่งถึงหน้าหาด", "DIRECT LONGTAIL LANDING")}
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">
            {t("ที่พักติดหน้าหาดคัดสรรพิเศษ", "Beachfront stays")}
          </h2>
        </div>

        <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
          {STAYS.map((s) => (
            <Link key={s.slug} href={`/stays/${s.slug}`} className="group block">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-[#f8f6f1]">
                <Img
                  src={s.image}
                  alt={s.name}
                  className="h-full w-full transition duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-neutral-800">
                  {loc(s.beach, lang)}
                </span>
              </div>
              <div className="mt-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="truncate text-base font-semibold text-neutral-900 group-hover:text-brand-700">
                    {s.name}
                  </h3>
                  <Rating value={s.rating} className="text-xs shrink-0" />
                </div>
                <p className="line-clamp-1 text-xs text-neutral-500">{loc(s.summary, lang)}</p>
                <p className="pt-0.5 text-sm text-neutral-600 tabular">
                  <span className="font-bold text-neutral-900">{thb(s.pricePerNight)}</span> / {t("คืน", "night")}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Official Mobility Partner: Hong Move 100% EV */}
      <section className="mx-auto max-w-6xl px-4 pb-8 pt-20 sm:px-6">
        <div className="overflow-hidden rounded-3xl bg-brand-900 p-7 text-white sm:p-10">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
            <div className="space-y-3 lg:col-span-8">
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                <Zap className="h-3.5 w-3.5" />
                <span>OFFICIAL AIRPORT EV PARTNER · HONGMOVE.COM</span>
              </div>
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                {t(
                  "รับตรงสนามบินหาดใหญ่ด้วยรถไฟฟ้า 100% Hong Move EV สู่ท่าเรือปากบารา",
                  "Official 100% EV Airport Transfers by Hong Move — Hat Yai to Pak Bara"
                )}
              </h2>
              <p className="max-w-2xl text-sm leading-relaxed text-brand-100">
                {t(
                  "รถไฟฟ้าสัมปทานประจำสนามบินหาดใหญ่ จอดรอรับใกล้ประตูขาเข้า เงียบ สะอาด ไร้มลพิษ เลือกได้ทั้งแบบส่วนตัว BYD Atto 3 / BYD M6 MPV หรือ Shared VIP ที่ซิงค์กับรอบสปีดโบ๊ท",
                  "Hat Yai Airport's official electric taxi fleet. Whisper-quiet BYD Atto 3 sedans and BYD M6 MPVs synced straight to your Pak Bara speedboat — use code HONGMOVE for ฿300 off."
                )}
              </p>
            </div>
            <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
              <Link
                href="/search?from=hdy&to=koh-lipe&van=hongmove-ev"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-coral-500 px-6 text-sm font-semibold text-white transition hover:bg-coral-600"
              >
                {t("จอง Hong Move EV", "Book Hong Move EV")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/journal/hong-move-ev-airport-taxi-hat-yai-to-pak-bara"
                className="inline-flex h-12 items-center gap-1.5 rounded-full border border-white/20 px-5 text-sm font-semibold text-white transition hover:bg-white/10"
              >
                {t("อ่านรีวิว", "Read review")}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Seatoo Journal Editorial Preview */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-10 flex items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">
              SEATOO JOURNAL
            </p>
            <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">
              {t("อ่านก่อนออกเดินทาง", "Island guides & field notes")}
            </h2>
          </div>
          <Link
            href="/journal"
            className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-900 underline-offset-4 hover:underline"
          >
            {t("อ่านทั้งหมด 8 บทความ", "All 8 guides")}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-7 md:grid-cols-3">
          {JOURNAL_ARTICLES.slice(0, 3).map((art) => (
            <Link key={art.slug} href={`/journal/${art.slug}`} className="group block">
              <div className="aspect-[16/10] overflow-hidden rounded-2xl bg-[#f8f6f1]">
                <Img
                  src={art.image}
                  alt={loc(art.title, lang)}
                  className="h-full w-full transition duration-700 group-hover:scale-105"
                />
              </div>
              <p className="mt-3.5 text-[11px] font-bold uppercase tracking-[0.12em] text-brand-700">
                {art.readMin} {t("นาทีในการอ่าน", "MIN READ")}
              </p>
              <h3 className="mt-1.5 text-base font-bold leading-snug text-neutral-900 group-hover:text-brand-700">
                {loc(art.title, lang)}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-sm text-neutral-500">
                {loc(art.excerpt, lang)}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Traveler Voices */}
      <section className="border-t border-[#e7e2d8] bg-[#f8f6f1] py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">
                {t("คะแนนเฉลี่ย 4.9 จาก 2,184 ทริป", "4.9 RATING ACROSS 2,184 TRIPS")}
              </p>
              <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">
                {t("เสียงจากผู้เดินทางจริง", "What travelers say")}
              </h2>
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {REVIEWS.map((r) => (
              <div key={r.name} className="flex flex-col justify-between rounded-2xl border border-[#e7e2d8] bg-white p-6">
                <div>
                  <Rating value={r.rating} className="text-xs" />
                  <p className="mt-4 text-sm leading-relaxed text-neutral-700">&ldquo;{loc(r.text, lang)}&rdquo;</p>
                </div>
                <div className="mt-6 border-t border-[#f0ece4] pt-4">
                  <p className="text-sm font-semibold text-neutral-900">{r.name}</p>
                  <p className="text-xs text-neutral-500">{loc(r.trip, lang)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <div className="mb-8 text-center">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-brand-700">FAQ</p>
          <h2 className="mt-2 text-3xl font-bold tracking-[-0.025em] text-neutral-900">
            {t("คำถามที่พบบ่อย", "Frequently asked questions")}
          </h2>
        </div>
        <HomeFaq />
      </section>
    </SiteShell>
  );
}
