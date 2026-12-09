import { BellRing, Link2, MessageCircle, PlaneLanding } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { SECTION_Y, TYPE } from "@/components/shared/type-scale";
import { CtaLink, PageHero, PRODUCT } from "@/components/website/marketing";
import { ResortInterestForm } from "@/components/website/resort-interest-form";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getT();
  return {
    title: t("สำหรับที่พัก", "For resorts"),
    description: t(
      "สำหรับที่พักบนเกาะหลีเป๊ะ: แนะนำแขกให้จองรถ–เรือจากสนามบินหาดใหญ่กับ SEATOO และรู้ก่อนแขกถึง สนใจคุยกับเรา",
      "For resorts on Koh Lipe: send your guests to SEATOO for the Hat Yai airport transfer, and know before they arrive. Talk to us about partnering.",
    ),
  };
}

/** W-5: what resorts get · how to join (form or WhatsApp). No payout promise of any kind (R-24). */
export default async function ForResortsPage() {
  const { lang, t } = await getT();

  const benefits = [
    {
      icon: PlaneLanding,
      title: t("แขกถึงเกาะแบบไม่ต้องลุ้น", "Guests reach the island without the guesswork"),
      body: t(
        `แขกรู้ตั้งแต่ตอนจองว่าเที่ยวบินทันเรือรอบไหน ถ้าเที่ยวบินที่เข้าเงื่อนไขดีเลย์ เราเลื่อนรอบให้ตาม${label("guarantee.name", "th")}`,
        `Guests know at booking which boat their flight makes. If an eligible flight is delayed, we move them under the ${label("guarantee.name", "en")}.`,
      ),
    },
    {
      icon: BellRing,
      title: t("รู้ก่อนแขกถึง", "Know before they arrive"),
      body: t(
        `ที่พักพาร์ทเนอร์ของ SEATOO ได้รับแจ้งราว ${PRODUCT.arrivalSyncMinutes} นาทีก่อนแขกถึง และได้รับแจ้งถ้าแขกถูกเลื่อนรอบเรือ`,
        `SEATOO partner resorts hear from us about ${PRODUCT.arrivalSyncMinutes} minutes before guests arrive, and if they've been moved to another boat.`,
      ),
    },
    {
      icon: Link2,
      title: t("ช่วยให้แขกจองตรง", "Help with direct booking"),
      body: t(
        "ใส่ลิงก์หน้าจองของ SEATOO ในอีเมลยืนยันของคุณ แขกจองและจ่ายกับ SEATOO เอง ถ้าคุณส่งข้อความหาแขกผ่าน Booking.com เราช่วยตั้งค่าให้ลิงก์ส่งถึงแขกได้",
        "Put the SEATOO booking link in your confirmation emails. Guests book and pay SEATOO themselves. If you message guests through Booking.com, we help you set it up so the link reaches them.",
      ),
    },
  ];

  return (
    <SiteShell>
      <PageHero
        compact
        image="/images/stay-idyllic.jpg"
        imageAlt={t("สระว่ายน้ำริมหาด", "A beachfront pool")}
        kicker={t("สำหรับที่พักบนเกาะหลีเป๊ะ", "For Koh Lipe resorts")}
        title={t("แขกถึงง่าย ฟร้อนท์รู้ก่อน", "Easy arrivals. A front desk that knows first.")}
        lead={t(
          `แนะนำแขกให้จองรถ–เรือจากสนามบินหาดใหญ่กับ SEATOO ราคา ฿${PRODUCT.priceThb.toLocaleString()} ต่อคน ไป–กลับ`,
          `Send your guests to SEATOO for the Hat Yai airport transfer: ฿${PRODUCT.priceThb.toLocaleString()} per person, round trip.`,
        )}
      >
        <CtaLink href="#interest">{t("คุยกับเรา", "Talk to us")}</CtaLink>
      </PageHero>

      <section className={`mx-auto max-w-6xl px-4 sm:px-6 ${SECTION_Y}`}>
        <h2 className={`${TYPE.h2} text-slate-900`}>{t("ที่พักได้อะไร", "What you get")}</h2>
        <ul className="mt-6 grid gap-6 md:grid-cols-3">
          {benefits.map((b) => (
            <li key={b.title} className="flex gap-4 md:flex-col">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                <b.icon className="h-5 w-5" aria-hidden />
              </span>
              <div>
                <h3 className="text-base font-semibold text-slate-900">{b.title}</h3>
                <p className={`${TYPE.small} mt-1 text-slate-600`}>{b.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section id="interest" className="scroll-mt-20 border-t border-stone-hairline bg-linen">
        <div className={`mx-auto grid max-w-6xl gap-8 px-4 sm:px-6 lg:grid-cols-12 ${SECTION_Y}`}>
          <div className="space-y-4 lg:col-span-5">
            <h2 className={`${TYPE.h2} text-slate-900`}>{t("คุยกับเราเรื่องเป็นพาร์ทเนอร์", "Talk to us about partnering")}</h2>
            <p className={`${TYPE.small} text-slate-600`}>
              {t(
                "กรอกฟอร์ม หรือทักเราทาง WhatsApp เราตกลงเงื่อนไขกับแต่ละที่พักเป็นราย ๆ ไป",
                "Fill in the form or message us on WhatsApp. We agree terms with each resort one by one.",
              )}
            </p>
            <a
              href={SUPPORT_WHATSAPP}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="resorts-whatsapp"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition hover:bg-white/70"
            >
              <MessageCircle className="h-4 w-4" aria-hidden />
              {label("action.ask_whatsapp", lang)}
            </a>
          </div>
          <div className="lg:col-span-7">
            <ResortInterestForm />
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
