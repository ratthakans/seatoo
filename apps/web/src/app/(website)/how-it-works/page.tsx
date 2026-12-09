import Link from "next/link";
import { ArrowRight, CalendarClock, CreditCard, MapPin, PlaneLanding, Sailboat } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { SectionHeader } from "@/components/shared/ui";
import { SECTION_Y, TYPE } from "@/components/shared/type-scale";
import { HomeFaq } from "@/components/website/home-faq";
import { HOW_IT_WORKS_FAQ } from "@/components/website/home-faq-data";
import { CtaLink, PageHero, PRODUCT } from "@/components/website/marketing";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getT();
  return {
    title: t("ใช้งานยังไง", "How it works"),
    description: t(
      "จองออนไลน์ รถตู้รับที่ Gate 4 สนามบินหาดใหญ่ เจ้าหน้าที่ SEATOO ที่ท่าเรือปากบารา เรือหางยาวส่งถึงหาดบนเกาะหลีเป๊ะ และยืนยันเวลารับขากลับทาง WhatsApp",
      "Book online, van at Hat Yai airport Gate 4, a SEATOO Host at Pak Bara pier, a longtail to your beach on Koh Lipe, and your return pickup confirmed on WhatsApp.",
    ),
  };
}

/** W-5: five steps, the price once, a short FAQ and one primary button. */
export default async function HowItWorksPage() {
  const { lang, t } = await getT();
  const price = `฿${PRODUCT.priceThb.toLocaleString()}`;

  const steps = [
    {
      icon: CreditCard,
      title: t("จองและจ่ายออนไลน์", "Book and pay online"),
      body: t(
        "กรอกเที่ยวบินที่ลงหาดใหญ่ เราเช็กว่าทันเรือรอบไหน จ่ายผ่าน Stripe แล้วได้ตั๋ว QR",
        "Enter your flight into Hat Yai. We check which boat it makes. Pay with Stripe and get a QR ticket.",
      ),
    },
    {
      icon: PlaneLanding,
      title: t("สนามบินหาดใหญ่ · Gate 4", "Hat Yai airport · Gate 4"),
      body: t(
        "ทีม SEATOO ส่งชื่อคนขับ ทะเบียนรถ และจุดนัดที่ Gate 4 ให้ทาง WhatsApp ถ้าเที่ยวบินเปลี่ยน เราแจ้งว่ารถคันไหนรอรับ",
        "The SEATOO team sends the driver's name, van plate and Gate 4 meeting point on WhatsApp. If your flight changes, we tell you which van will meet you.",
      ),
    },
    {
      icon: MapPin,
      title: t("ท่าเรือปากบารา · Counter B", "Pak Bara pier · Counter B"),
      body: t(
        "เจ้าหน้าที่ SEATOO รอที่ Counter B พร้อมตั๋วเรือของคุณ ลงรถแล้วรอขึ้นเรือได้เลย",
        "A SEATOO Host waits at Counter B with your boat tickets. Step off the van and wait for the boat.",
      ),
    },
    {
      icon: Sailboat,
      title: t("ถึงหาดบนเกาะหลีเป๊ะ", "Your beach on Koh Lipe"),
      body: t(
        "สปีดโบ๊ทเทียบโป๊ะหาดพัทยา แล้วต่อเรือหางยาวไปหาดที่คุณพัก ค่าเรือหางยาวรวมในราคาแล้ว",
        "The speedboat docks at the Pattaya Beach pontoon, then a longtail takes you to your beach. The longtail is in the price.",
      ),
    },
    {
      icon: CalendarClock,
      title: t("ขากลับ", "The way back"),
      body: t(
        `เรายืนยันเวลารับทาง WhatsApp ล่วงหน้า ${PRODUCT.returnConfirmHours} ชั่วโมง แล้วพาคุณกลับถึงสนามบินหาดใหญ่`,
        `We confirm your pickup time on WhatsApp ${PRODUCT.returnConfirmHours} hours ahead, then take you back to Hat Yai airport.`,
      ),
    },
  ];

  return (
    <SiteShell>
      <PageHero
        compact
        image="/images/hero-lipe.jpg"
        imageAlt={t("เกาะหลีเป๊ะ ทะเลอันดามัน", "Koh Lipe, Andaman Sea")}
        imageClassName="object-[center_65%]"
        kicker={t("ใช้งานยังไง", "How it works")}
        title={t("จากสนามบินถึงหาด ในตั๋วเดียว", "Airport to beach, one ticket")}
        lead={t("สนามบินหาดใหญ่ → ท่าเรือปากบารา → เกาะหลีเป๊ะ", "Hat Yai airport → Pak Bara pier → Koh Lipe")}
      />

      <section className={`mx-auto max-w-3xl px-4 sm:px-6 ${SECTION_Y}`}>
        <ol className="space-y-6" data-testid="how-steps">
          {steps.map((s, i) => (
            <li key={s.title} className="flex gap-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h2 className="text-base font-semibold text-slate-900">
                  <span className="tabular text-brand-600">{i + 1}.</span> {s.title}
                </h2>
                <p className={`${TYPE.small} mt-1 text-slate-600`}>{s.body}</p>
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-12 rounded-2xl bg-linen p-6">
          <p className={`${TYPE.h2} text-slate-900 tabular`}>{t(`${price} ต่อคน ไป–กลับ`, `${price} per person, round trip`)}</p>
          <p className={`${TYPE.small} mt-2 text-slate-600`}>
            {t(
              `ค่าอุทยานแห่งชาติตะรุเตาไม่รวม จ่ายเองที่เกาะ (ต่างชาติ ฿${PRODUCT.parkFeeForeignThb} · คนไทย ฿${PRODUCT.parkFeeThaiThb})`,
              `Not included: the Tarutao National Park fee, paid on site (foreign visitors ฿${PRODUCT.parkFeeForeignThb} · Thai ฿${PRODUCT.parkFeeThaiThb}).`,
            )}
          </p>
          <CtaLink href="/book" className="mt-6">
            {label("action.book_now", lang)}
          </CtaLink>
        </div>
      </section>

      <section className="border-t border-stone-hairline bg-linen">
        <div className={`mx-auto max-w-3xl px-4 sm:px-6 ${SECTION_Y}`}>
          <SectionHeader title={t("คำถามที่พบบ่อย", "Questions")} />
          <HomeFaq items={HOW_IT_WORKS_FAQ} />
          <ul className="mt-6 space-y-2 text-sm font-semibold">
            <li>
              <Link href="/guarantee" className="inline-flex items-center gap-1 text-brand-800 hover:underline">
                {label("guarantee.name", lang)}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </li>
            <li>
              <Link href="/planner" className="inline-flex items-center gap-1 text-brand-800 hover:underline">
                {t("เช็กว่าเที่ยวบินทันเรือไหม", "Check if your flight makes the boat")}
                <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </SiteShell>
  );
}
