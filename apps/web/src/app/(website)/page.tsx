import Link from "next/link";
import { ArrowUpRight, BellRing, Check, Hotel, Plane, ShieldCheck, UserRound } from "lucide-react";
import { thb } from "@seatoo/domain/format";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { Img } from "@/components/shared/ui";
import { ResortPicker } from "@/components/booking/resort-picker";
import { HomeFaq } from "@/components/website/home-faq";
import { keepWords } from "@/components/website/keep-words";
import { CtaLink, Kicker, PRODUCT, RouteStrip, SectionHead } from "@/components/website/marketing";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { lang, t } = await getT();

  const pillars = [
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
      kicker: "02 · SEATOO HOST",
      title: t("มีคนรับทุกจุดต่อ", "A Host at every hand-off"),
      desc: t(
        "SEATOO Host ดูแลคุณที่สนามบิน ท่าเรือปากบารา และตอนขึ้นเกาะ — ไม่ต้องหาเคาน์เตอร์หรือต่อคิวเอง",
        "A SEATOO Host meets you at the airport, at Pak Bara pier and on arrival at Koh Lipe — no counters to find, no queues to work out.",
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

  return (
    <SiteShell>
      {/* Hero */}
      <section className="relative flex min-h-[78vh] flex-col justify-end overflow-hidden bg-brand-900">
        <Img priority src="/images/hero-lipe.jpg" alt="Koh Lipe, Andaman Sea" className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#041d2c]/90 via-[#041d2c]/35 to-[#041d2c]/20" />

        <div className="relative mx-auto w-full max-w-6xl px-4 pb-14 pt-24 sm:px-6 sm:pb-20">
          <div className="max-w-3xl space-y-5 text-white">
            <p className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-3.5 py-1.5 text-xs font-semibold tracking-wide backdrop-blur-md">
              HDY → {t("ปากบารา", "Pak Bara")} → {t("เกาะหลีเป๊ะ", "Koh Lipe")}
            </p>

            <h1 className="text-4xl font-bold tracking-[-0.03em] sm:text-6xl sm:leading-[1.06]">
              {lang === "en" ? (
                <>
                  From Hat Yai airport{" "}
                  <span className="font-editorial italic font-normal text-[#f8f6f1]">to your resort&apos;s front desk.</span>
                </>
              ) : (
                <>
                  จากสนามบิน<span className="nobr">หาดใหญ่</span>
                  <br />
                  <span className="text-white/90">
                    ถึงหน้า<span className="nobr">ฟร้อนท์รีสอร์ต</span>
                    <wbr />
                    <span className="nobr">บนเกาะหลีเป๊ะ</span>
                  </span>
                </>
              )}
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-white/85 sm:text-lg">
              {keepWords(
                t(
                  "รถ เรือ และคนดูแลตลอดทาง ในราคาเดียวไป–กลับ ติดตามเที่ยวบินสด มี SEATOO Host ทุกจุดต่อ และรับประกันการเดินทางถึงเกาะ",
                  "Van, boat and a person looking after you the whole way — one round-trip price. Live flight tracking, a SEATOO Host at every hand-off, and a guarantee that you get to the island.",
                ),
              )}
            </p>

            <div className="flex flex-wrap items-end gap-x-6 gap-y-3 pt-2">
              <div>
                <p className="text-4xl font-bold tabular">{thb(PRODUCT.priceThb)}</p>
                <p className="text-sm text-white/75">
                  {t("ต่อคน ไป–กลับ", "per person, round trip")} · ≈ US${PRODUCT.priceUsdApprox}
                </p>
              </div>
            </div>
          </div>

          {/* D-1: on phones one full-width CTA with two quiet text links under it; pills side by side from sm. */}
          <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <CtaLink href="/planner" className="w-full sm:w-auto">
              {t("เช็กเที่ยวบินแล้วจอง", "Check your flight & book")}
            </CtaLink>
            <div className="flex items-center justify-center gap-x-8 sm:contents">
              <HeroLink href="/how-it-works">{t("ดูว่าทำงานอย่างไร", "See how it works")}</HeroLink>
              <HeroLink href="/guarantee">{t("การรับประกัน", "The guarantee")}</HeroLink>
            </div>
          </div>
        </div>
      </section>

      {/* Route */}
      <section className="border-b border-[#e7e2d8] bg-[#f8f6f1]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <SectionHead
            kicker={t("เส้นทางเดียว ทำให้ดีที่สุด", "ONE ROUTE, DONE PROPERLY")}
            title={t("หนึ่งการจอง ครบทุกช่วง", "One booking covers every leg")}
          />
          <RouteStrip
            stops={[
              {
                label: t("สนามบินหาดใหญ่ (HDY)", "Hat Yai Airport (HDY)"),
                sub: t("SEATOO Host รอรับที่ขาเข้า พาขึ้นรถไปท่าเรือ", "Your SEATOO Host meets you in arrivals and walks you to the van."),
              },
              {
                label: t("ท่าเรือปากบารา", "Pak Bara pier"),
                sub: t(
                  "Host ต้อนรับที่ท่าเรือ จัดการเช็กอินเรือให้ ไม่ต้องต่อคิวเอง",
                  "A Host welcomes you at the pier and handles boat check-in for you.",
                ),
              },
              {
                label: t("เกาะหลีเป๊ะ → รีสอร์ต", "Koh Lipe → your resort"),
                sub: t(
                  "เราแจ้งรีสอร์ตล่วงหน้าก่อนคุณถึง และพากลับในขากลับอีกด้วย",
                  "We alert your resort before you arrive — and bring you back on the return leg.",
                ),
              },
            ]}
          />
          <p className="mt-6 text-sm text-neutral-600">
            {t(
              `รวมทุกอย่างแล้ว ยกเว้นค่าธรรมเนียมอุทยานแห่งชาติตะรุเตา (ต่างชาติ ฿${PRODUCT.parkFeeForeignThb} / คนไทย ฿${PRODUCT.parkFeeThaiThb}) ที่ชำระหน้างาน`,
              `Everything is included except the Tarutao National Park fee, paid on site (foreign visitors ฿${PRODUCT.parkFeeForeignThb} / Thai ฿${PRODUCT.parkFeeThaiThb}).`,
            )}
          </p>
        </div>
      </section>

      {/* Pillars */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHead kicker={t("ทำไมต้อง SEATOO", "WHY SEATOO")} title={t("การเดินทางที่ไม่ต้องลุ้น", "Island arrival, without the guesswork")} />
        <div className="grid gap-x-10 gap-y-10 sm:grid-cols-2">
          {pillars.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.kicker} className="space-y-2.5">
                <div className="flex items-center gap-2 text-[11px] font-bold tracking-[0.14em] text-brand-700">
                  <Icon className="h-4 w-4" />
                  <span>{p.kicker}</span>
                </div>
                <h3 className="text-lg font-bold tracking-tight text-neutral-900">{keepWords(p.title)}</h3>
                <p className="text-sm leading-relaxed text-neutral-600">{keepWords(p.desc)}</p>
              </div>
            );
          })}
        </div>
        <div className="mt-10 flex flex-wrap gap-3">
          <CtaLink href="/how-it-works" variant="outline">
            {t("ดูขั้นตอนทั้งหมด", "Walk through the journey")}
          </CtaLink>
        </div>
      </section>

      {/* Guarantee teaser */}
      <section className="bg-brand-900 text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:items-center">
          <div className="space-y-4 lg:col-span-7">
            <Kicker className="text-brand-200">Seamless Arrival Guarantee</Kicker>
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

      {/* How to book + resorts */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-col rounded-3xl border border-[#e7e2d8] bg-[#f8f6f1] p-6 sm:p-8">
            <Kicker>{t("สำหรับแขก", "FOR GUESTS")}</Kicker>
            <h3 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
              {keepWords(t("จองผ่านลิงก์จากรีสอร์ตของคุณ", "Book through your resort's link"))}
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-neutral-600">
              {t(
                "SEATOO ขายผ่านรีสอร์ตพาร์ทเนอร์บนเกาะหลีเป๊ะ มองหาลิงก์ SEATOO ในอีเมลยืนยันการจองห้องพักของคุณ ใส่เลขเที่ยวบิน แล้วเราจะบอกทันทีว่าเที่ยวบินเข้าเงื่อนไขหรือไม่",
                "SEATOO is offered through partner resorts on Koh Lipe. Look for the SEATOO link in your hotel confirmation email, enter your flight number, and we'll tell you straight away whether it's eligible.",
              )}
            </p>
            <div className="mt-6 space-y-2">
              <p className="text-sm font-semibold text-neutral-900">
                {t("ไม่มีลิงก์? เลือกรีสอร์ตที่คุณพักเพื่อจองได้เลย", "No link? Pick the resort you're staying at to book")}
              </p>
              <ResortPicker grid />
            </div>
            <div className="mt-auto flex flex-wrap gap-x-6 gap-y-3 pt-6">
              <Link
                href="/planner"
                className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-900 underline-offset-4 hover:underline"
              >
                {t("เช็กเที่ยวบินก่อนจอง", "Check your flight first")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
              <Link
                href="/account"
                className="inline-flex items-center gap-1 text-sm font-semibold text-neutral-900 underline-offset-4 hover:underline"
              >
                {t("จองแล้ว? ดูสถานะทริป", "Already booked? Check your trip")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>

          <div className="flex flex-col rounded-3xl bg-neutral-900 p-6 text-white sm:p-8">
            <Kicker className="text-brand-200">{t("สำหรับรีสอร์ต", "FOR RESORTS")}</Kicker>
            <h3 className="mt-2 text-2xl font-bold tracking-tight">{t("ให้แขกมาถึงแบบอารมณ์ดี", "Guests who arrive happy")}</h3>
            <p className="mt-3 text-sm leading-relaxed text-white/75">
              {keepWords(
                t(
                  "รีสอร์ตบูติกบนเกาะหลีเป๊ะ: ฝังลิงก์ SEATOO ในอีเมลยืนยัน แขกจองและจ่ายกับเราโดยตรง",
                  "Boutique resorts on Koh Lipe: add the SEATOO link to your confirmation email and guests book and pay us directly.",
                ),
              )}
            </p>

            {/* D-1: same facts as /for-resorts, so the dark card carries as much as the guest card. */}
            <div className="mt-6 flex items-end gap-4 border-y border-white/10 py-5">
              <p className="text-5xl font-bold tabular leading-none tracking-tight">{PRODUCT.commissionPct}%</p>
              <p className="pb-1 text-sm leading-snug text-white/75">
                {t("คอมมิชชั่นทุกการจองผ่านลิงก์ของรีสอร์ต", "commission on every booking made through your link")}
              </p>
            </div>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-white/85">
              {[
                t("ไม่มีงานเพิ่ม: ทีมไม่ต้องรับเงิน ไม่ต้องประสานรถ–เรือ", "Zero admin: no payments to take, no van or boat to arrange"),
                t(
                  `Arrival Sync: ฟร้อนท์รู้ประมาณ ${PRODUCT.arrivalSyncMinutes} นาทีก่อนแขกถึง`,
                  `Arrival Sync: your front desk hears about ${PRODUCT.arrivalSyncMinutes} minutes before guests arrive`,
                ),
                t("SEATOO Host ดูแลแขกทุกจุดต่อ ตั้งแต่สนามบินหาดใหญ่", "A SEATOO Host looks after guests at every hand-off from Hat Yai airport"),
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

            <div className="mt-auto flex flex-wrap gap-3 pt-8">
              <Link
                href="/for-resorts"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-white px-5 text-sm font-semibold text-neutral-900 transition hover:bg-white/90"
              >
                <Hotel className="h-4 w-4" />
                {t("สำหรับเจ้าของรีสอร์ต", "For resort owners")}
              </Link>
              <Link
                href="/register/partner"
                className="inline-flex h-11 items-center gap-1 px-1 text-sm font-semibold text-white underline-offset-4 hover:underline"
              >
                {t("สมัครเป็นพาร์ทเนอร์", "Apply as a partner")}
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="border-t border-[#e7e2d8] bg-[#f8f6f1]">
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

/** Secondary hero link: a quiet underlined text link on phones, a ghost pill from `sm` (D-1). */
function HeroLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-sm font-semibold text-white underline decoration-white/40 underline-offset-4 transition sm:h-12 sm:rounded-full sm:border sm:border-white/25 sm:px-6 sm:no-underline sm:hover:bg-white/10"
    >
      {children}
      <ArrowUpRight className="h-4 w-4" />
    </Link>
  );
}
