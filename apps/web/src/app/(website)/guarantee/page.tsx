import { label } from "@seatoo/design-tokens";
import Link from "next/link";
import { BedDouble, CheckCircle2, CloudLightning, Plane, Ship, XCircle } from "lucide-react";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { keepWords } from "@/components/website/keep-words";
import { CtaLink, Kicker, PageHero, PRODUCT, SectionHead } from "@/components/website/marketing";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Seamless Arrival Guarantee",
  description:
    "What happens if your flight into Hat Yai is delayed and you miss the boat to Koh Lipe — in plain language. Full wording in our Terms.",
};

/**
 * Plain-language summary of the Seamless Arrival Guarantee.
 * Source of truth is /terms section 1 — keep both in sync.
 */
export default async function GuaranteePage() {
  const { lang, t } = await getT();
  const cap = `฿${PRODUCT.overnightCapThb.toLocaleString()}`;

  const steps = [
    {
      icon: Plane,
      title: t("1. เที่ยวบินของคุณเข้าเงื่อนไข", "1. Your flight is eligible"),
      body: t(
        `การจองระบุเที่ยวบินขาเข้าสนามบินหาดใหญ่ (HDY) ที่ลงจอดตามตารางไม่เกินเวลาตัดรับ (Connection Cutoff) ที่แสดงตอนจอง เช่น เรือรอบ ${PRODUCT.exampleBoat} เวลาตัดรับคือ ${PRODUCT.exampleCutoff} ระบบจะบอกตั้งแต่ตอนจองว่าเที่ยวบินของคุณเข้าเงื่อนไขหรือไม่`,
        `Your booking names an inbound flight to Hat Yai (HDY) that is scheduled to land by the connection cutoff shown at booking — for example, ${PRODUCT.exampleCutoff} for the ${PRODUCT.exampleBoat} boat. We tell you at booking whether your flight is eligible.`,
      ),
    },
    {
      icon: Ship,
      title: t("2. ล่าช้าจนตกเรือ → รอบถัดไปฟรี", "2. Delayed and miss the boat → next van and boat, free"),
      body: t(
        "ถ้าเที่ยวบินนั้นล่าช้าจนไม่ทันเรือรอบที่จองไว้ เราย้ายคุณไปรถ–เรือรอบถัดไปที่มีที่นั่ง โดยไม่มีค่าใช้จ่ายเพิ่ม",
        "If that flight is delayed and you can't make the boat you booked, we move you to the next van and boat with seats, at no extra cost.",
      ),
    },
    {
      icon: BedDouble,
      title: t("3. ไม่มีรอบในวันเดียวกัน → เรือเช้า + ที่พัก 1 คืน", "3. No more boats that day → morning boat + one night"),
      body: t(
        `ถ้าไม่มีรอบในวันเดียวกันแล้ว เราจัดเรือรอบเช้าวันถัดไป พร้อมที่พักพาร์ทเนอร์ใกล้ท่าเรือ 1 คืน (วงเงินไม่เกิน ${cap} ต่อห้อง) โดยไม่มีค่าใช้จ่ายเพิ่ม`,
        `If there are no more boats that day, we book you on the next-morning boat and put you up for one night at a partner stay near the pier (up to ${cap} per room), at no extra cost.`,
      ),
    },
  ];

  const notCovered = [
    t("เที่ยวบินที่ลงจอดตามตารางหลังเวลาตัดรับ", "Flights scheduled to land after the connection cutoff"),
    t("การเปลี่ยนเที่ยวบินโดยผู้เดินทางเอง", "Flight changes you make yourself"),
    t("กรณีผู้เดินทางไม่มาตามนัด (No-show)", "Not showing up (no-show)"),
  ];

  return (
    <SiteShell>
      <PageHero
        image="/images/exp-longtail.jpg"
        imageAlt={t("เรือหางยาวจอดในน้ำทะเลใส", "A longtail boat in clear water")}
        kicker={label("guarantee.name", lang)}
        title={t("เครื่องดีเลย์จนตกเรือ เราพาคุณไปถึงเกาะ", "If a delay makes you miss the boat, we still get you to the island")}
        lead={t(
          "สรุปแบบเข้าใจง่ายว่าการรับประกันครอบคลุมอะไร และไม่ครอบคลุมอะไร ข้อความฉบับเต็มอยู่ในเงื่อนไขการให้บริการ",
          "A plain-language summary of what the guarantee covers and what it doesn't. The full wording is in our Terms.",
        )}
      >
        <CtaLink href="/terms" variant="ghost">
          {t("อ่านเงื่อนไขฉบับเต็ม", "Read the full Terms")}
        </CtaLink>
      </PageHero>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHead kicker={t("ทำงานอย่างไร", "HOW IT WORKS")} title={t("สามขั้นตอน", "Three steps")} />
        <div className="grid gap-6 md:grid-cols-3">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.title} className="rounded-2xl border border-stone-hairline bg-white p-6">
                <Icon className="h-6 w-6 text-brand-700" />
                <h3 className="mt-4 text-base font-bold text-neutral-900">{keepWords(s.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{s.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-y border-stone-hairline bg-linen">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-2">
          <div>
            <Kicker>{t("สิ่งที่ควรรู้", "GOOD TO KNOW")}</Kicker>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
              {keepWords(t("เป็นบริการ ไม่ใช่ประกันภัย", "It's a service, not insurance"))}
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-neutral-700">
              <li className="flex gap-3">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                {t(
                  "เราจัดหาการเดินทางและที่พักทดแทนให้ (In-kind Service) ซึ่งรวมอยู่ในราคาแล้ว",
                  "We arrange replacement transport and accommodation for you (an in-kind service), already included in the price.",
                )}
              </li>
              <li className="flex gap-3">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                {t("ไม่ใช่ประกันภัย และไม่มีการจ่ายเงินสดชดเชย", "It is not insurance, and there is no cash compensation.")}
              </li>
            </ul>
          </div>
          <div>
            <Kicker>{t("ไม่ครอบคลุม", "NOT COVERED")}</Kicker>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
              {keepWords(t("กรณีที่การรับประกันไม่ใช้", "When the guarantee doesn't apply"))}
            </h2>
            <ul className="mt-5 space-y-3 text-sm leading-relaxed text-neutral-700">
              {notCovered.map((n) => (
                <li key={n} className="flex gap-3">
                  <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-neutral-400" />
                  {n}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="rounded-3xl border border-amber-200 bg-amber-50 p-8">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-amber-800">
            <CloudLightning className="h-4 w-4" />
            <span>{t("เหตุสุดวิสัย", "Force majeure")}</span>
          </div>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
            {keepWords(t("ถ้าประกาศงดเดินเรือ", "If sailings are suspended"))}
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-700">
            {t(
              "หากกรมเจ้าท่าหรือหน่วยงานราชการประกาศงดเดินเรือเนื่องจากคลื่นลมแรง พายุ หรือเหตุสุดวิสัยอื่น SEATOO Host จะเลื่อนรอบรถ–เรือให้โดยไม่คิดค่าบริการเพิ่ม และช่วยจัดหาที่พักในราคาพาร์ทเนอร์ แต่ผู้เดินทางเป็นผู้ชำระค่าที่พักเอง",
              "If the Marine Department or another authority suspends sailings because of strong wind, storms or other force majeure, your SEATOO Host will rebook your van and boat at no extra charge and help you find a room at partner rates — but you pay for that accommodation yourself.",
            )}
          </p>
        </div>

        <div className="mt-6 rounded-3xl border border-brand-200 bg-brand-50/70 p-8">
          <Kicker>{t("มาตรฐานเวลาขากลับ (INBOUND CUTOFF)", "RETURN CONNECTION (INBOUND CUTOFF)")}</Kicker>
          <h2 className="mt-2 text-2xl font-bold tracking-tight text-neutral-900">
            {keepWords(t("เรือขากลับ 09:30 รองรับเฉพาะไฟล์ทออกหลัง 15:30 น.", "The 09:30 return boat supports HDY flights at 15:30 or later"))}
          </h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-neutral-700">
            {t(
              "เพื่อเผื่อเวลาเรือจากเกาะหลีเป๊ะ ท่าเรือ รถตู้ไปสนามบินหาดใหญ่ และเช็กอินสายการบินอย่างปลอดภัย: เรือ 09:30 → ไฟล์ทออก ≥ 15:30 · เรือ 11:30 → ≥ 17:30 · เรือ 13:30 → ≥ 19:30 ทั้งนี้การรับประกันไม่ครอบคลุมค่าตั๋วเครื่องบินใบใหม่กรณีเกิดเหตุสุดวิสัย",
              "To allow safe time for the boat, Pak Bara transfer, van to HDY and airport check-in: 09:30 boat → flights ≥ 15:30 · 11:30 boat → ≥ 17:30 · 13:30 boat → ≥ 19:30. The guarantee does not cover replacement airline tickets in force majeure events.",
            )}
          </p>
        </div>

        <p className="mt-8 text-sm text-neutral-600">
          {t("ข้อความนี้เป็นฉบับสรุป หากมีข้อแตกต่าง ให้ถือตาม", "This page is a summary. If anything differs, the")}{" "}
          <Link href="/terms" className="font-semibold text-brand-700 underline underline-offset-4">
            {t("เงื่อนไขการให้บริการ", "Terms of Service")}
          </Link>{" "}
          {t("เป็นหลัก", "take precedence.")}
        </p>
      </section>
    </SiteShell>
  );
}
