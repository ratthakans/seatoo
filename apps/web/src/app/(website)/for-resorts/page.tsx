import { BellRing, ClipboardCheck, Link2, Percent, ShieldCheck, Star } from "lucide-react";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { keepWords } from "@/components/website/keep-words";
import { CtaLink, Kicker, PageHero, PARTNER_EMAIL, PRODUCT, SectionHead } from "@/components/website/marketing";
import { ResortInterestForm } from "@/components/website/resort-interest-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "For resorts",
  description: `For boutique resorts on Koh Lipe: offer your guests a hosted Hat Yai airport-to-resort transfer, get real-time Arrival Sync at the front desk, and earn ${PRODUCT.commissionPct}% commission with zero admin.`,
};

export default async function ForResortsPage() {
  const { t } = await getT();

  const benefits = [
    {
      icon: Star,
      title: t("ปกป้องคะแนนรีวิว", "Protect your review scores"),
      body: t(
        "การเดินทางจากหาดใหญ่ไปหลีเป๊ะคือช่วงแรกของวันหยุดแขก ถ้าวุ่นวายหรือตกเรือ ความประทับใจแรกที่รีสอร์ตก็เสียไปด้วย SEATOO ดูแลด้วยระบบ Auto-Dispatch Gate 4 + SEATOO Pier Host ที่ปากบารา + 100% Cashless หางยาวโป๊ะ และ Seamless Arrival Guarantee",
        "The Hat Yai-to-Lipe journey is the first part of your guest's holiday — if it goes wrong, their first impression of your resort goes with it. SEATOO runs Auto-Dispatch at HDY Gate 4, a dedicated Pier Host at Pak Bara, 100% cashless pontoon handovers, and the Seamless Arrival Guarantee.",
      ),
    },
    {
      icon: BellRing,
      title: t("Arrival Sync สำหรับฟร้อนท์", "Arrival Sync for your front desk"),
      body: t(
        `ฟร้อนท์ได้รับแจ้งแบบเรียลไทม์ประมาณ ${PRODUCT.arrivalSyncMinutes} นาทีก่อนแขกถึง และรู้ทันทีถ้าแขกถูกเลื่อนรอบ ไม่ต้องโทรตามหรือเดาเวลา`,
        `Your front desk gets a real-time heads-up about ${PRODUCT.arrivalSyncMinutes} minutes before guests arrive — and knows straight away if they've been moved to a later boat. No chasing, no guessing.`,
      ),
    },
    {
      icon: Percent,
      title: t(`ไม่มีงานเพิ่ม + คอมมิชชั่น ${PRODUCT.commissionPct}%`, `Zero admin + ${PRODUCT.commissionPct}% commission`),
      body: t(
        `แขกจองและชำระเงินกับ SEATOO โดยตรงผ่านลิงก์ของรีสอร์ต ทีมคุณไม่ต้องรับเงิน ไม่ต้องประสานรถเรือ และได้คอมมิชชั่น ${PRODUCT.commissionPct}% จากทุกการจองผ่านลิงก์ของคุณ`,
        `Guests book and pay SEATOO directly through your resort's link. Your team handles no payments and no van or boat coordination — and you earn ${PRODUCT.commissionPct}% commission on every booking made through your link.`,
      ),
    },
    {
      icon: ShieldCheck,
      title: t("ช่วยตั้งค่า Booking.com Allowlist", "Help with the Booking.com allowlist"),
      body: t(
        "ถ้ารีสอร์ตส่งข้อความหาแขกผ่าน Booking.com เราช่วยแนะนำขั้นตอนเพิ่มลิงก์ SEATOO ใน allowlist เพื่อให้ลิงก์ส่งถึงแขกได้",
        "If you message guests through Booking.com, we walk you through adding the SEATOO link to your allowlist so it reaches them.",
      ),
    },
  ];

  const steps = [
    {
      icon: ClipboardCheck,
      title: t("1. คุยกันและลงนาม LOI", "1. Talk to us and sign an LOI"),
      body: t("กรอกฟอร์มด้านล่าง เราติดต่อกลับเพื่อคุยรายละเอียดช่วงทดลอง", "Fill in the form below and we'll get back to you about the pilot."),
    },
    {
      icon: Link2,
      title: t("2. รับลิงก์ของรีสอร์ต", "2. Get your resort link"),
      body: t(
        "เราสร้างลิงก์จองในชื่อรีสอร์ตของคุณ เช่น seatoo.co/r/ชื่อรีสอร์ต",
        "We set up a booking link branded for your resort, like seatoo.co/r/your-resort.",
      ),
    },
    {
      icon: BellRing,
      title: t("3. ใส่ลิงก์ในอีเมลยืนยัน", "3. Add it to your confirmation emails"),
      body: t(
        "แขกจองการเดินทางเอง คุณได้รับ Arrival Sync และคอมมิชชั่น",
        "Guests book their transfer themselves; you get Arrival Sync and commission.",
      ),
    },
  ];

  return (
    <SiteShell>
      <PageHero
        image="/images/stay-idyllic.jpg"
        imageAlt={t("สระว่ายน้ำรีสอร์ตริมหาด", "A beachfront resort pool")}
        kicker={t("สำหรับรีสอร์ตบนเกาะหลีเป๊ะ", "FOR KOH LIPE RESORTS")}
        title={t("แขกมาถึงแบบอารมณ์ดี ฟร้อนท์รู้ล่วงหน้า", "Guests who arrive happy. A front desk that knows they're coming.")}
        lead={t(
          `สำหรับรีสอร์ตบูติกบนเกาะหลีเป๊ะ: เสนอบริการรับส่งพร้อมคนดูแลจากสนามบินหาดใหญ่ถึงรีสอร์ต ราคา ฿${PRODUCT.priceThb.toLocaleString()} ต่อคน ไป–กลับ ผ่านลิงก์ในอีเมลยืนยันของคุณ`,
          `For boutique resorts on Koh Lipe: offer your guests a hosted Hat Yai airport-to-resort transfer — ฿${PRODUCT.priceThb.toLocaleString()} per person, round trip — through a link in your confirmation email.`,
        )}
      >
        <CtaLink href="#interest">{t("สนใจเป็นพาร์ทเนอร์", "Become a partner")}</CtaLink>
        <CtaLink href="/how-it-works" variant="ghost">
          {t("ดูประสบการณ์ของแขก", "See the guest experience")}
        </CtaLink>
      </PageHero>

      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <SectionHead kicker={t("สิ่งที่รีสอร์ตได้", "WHAT YOU GET")} title={t("ทำไมต้องเป็นพาร์ทเนอร์กับ SEATOO", "Why partner with SEATOO")} />
        <div className="grid gap-6 sm:grid-cols-2">
          {benefits.map((b) => {
            const Icon = b.icon;
            return (
              <div key={b.title} className="rounded-2xl border border-stone-hairline bg-white p-6">
                <Icon className="h-6 w-6 text-brand-700" />
                <h3 className="mt-4 text-lg font-bold text-neutral-900">{keepWords(b.title)}</h3>
                <p className="mt-2 text-sm leading-relaxed text-neutral-600">{b.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="border-y border-stone-hairline bg-linen">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <SectionHead kicker={t("เริ่มต้น", "GETTING STARTED")} title={t("สามขั้นตอน", "Three steps")} />
          <ol className="grid gap-6 md:grid-cols-3">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <li key={s.title} className="space-y-2">
                  <Icon className="h-5 w-5 text-brand-700" />
                  <h3 className="text-base font-bold text-neutral-900">{keepWords(s.title)}</h3>
                  <p className="text-sm leading-relaxed text-neutral-600">{s.body}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <section id="interest" className="mx-auto grid max-w-6xl scroll-mt-20 gap-10 px-4 py-20 sm:px-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <Kicker>{t("แสดงความสนใจ", "REGISTER INTEREST")}</Kicker>
          <h2 className="text-3xl font-bold tracking-[-0.025em] text-neutral-900">
            {keepWords(t("คุยกับเราเรื่องช่วงทดลอง", "Talk to us about the pilot"))}
          </h2>
          <p className="text-sm leading-relaxed text-neutral-600">
            {t(
              "บอกเราเกี่ยวกับรีสอร์ตของคุณ หรือแจ้งว่าพร้อมลงนามหนังสือแสดงเจตจำนง (LOI) แล้วเราจะติดต่อกลับ",
              "Tell us about your resort, or let us know you're ready to sign a Letter of Intent, and we'll be in touch.",
            )}
          </p>
          <p className="text-sm text-neutral-600">
            {t("หรืออีเมลถึง", "Or email")}{" "}
            <a href={`mailto:${PARTNER_EMAIL}`} className="font-semibold text-brand-700 underline underline-offset-4">
              {PARTNER_EMAIL}
            </a>
          </p>
        </div>
        <div className="lg:col-span-7">
          <ResortInterestForm />
        </div>
      </section>
    </SiteShell>
  );
}
