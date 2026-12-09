import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageCircle, XCircle } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { SUPPORT_WHATSAPP } from "@seatoo/domain/contact";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { SECTION_Y, TYPE } from "@/components/shared/type-scale";
import { PageHero, PRODUCT } from "@/components/website/marketing";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { lang, t } = await getT();
  return {
    title: label("guarantee.name", lang),
    description: t(
      "เครื่องลงหาดใหญ่ดีเลย์จนตกเรือไปเกาะหลีเป๊ะ: อะไรครอบคลุม อะไรไม่ครอบคลุม และทำยังไงต่อ ฉบับเต็มอยู่ในเงื่อนไขการให้บริการ",
      "If a delayed flight into Hat Yai makes you miss the Koh Lipe boat: what's covered, what isn't, and what to do. Full wording in our Terms.",
    ),
  };
}

/**
 * W-5: plain-language summary of the guarantee — covered · not covered · how to claim · link to the terms.
 * Source of truth is /terms section 1: keep both in sync.
 */
export default async function GuaranteePage() {
  const { lang, t } = await getT();
  const cap = `฿${PRODUCT.overnightCapThb.toLocaleString()}`;

  const covered = [
    t(
      `เส้นทางหาดใหญ่ → เกาะหลีเป๊ะ กับเที่ยวบินที่คุณระบุตอนจอง ซึ่งลงหาดใหญ่ตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง (เช่น เรือ ${PRODUCT.exampleBoat} ต้องลงไม่เกิน ${PRODUCT.exampleCutoff})`,
      `Hat Yai → Koh Lipe, with the flight you give us at booking, scheduled to land at Hat Yai by the cutoff shown at booking (for example, by ${PRODUCT.exampleCutoff} for the ${PRODUCT.exampleBoat} boat).`,
    ),
    t(
      "ถ้าเที่ยวบินนั้นดีเลย์จนตกเรือ เราย้ายคุณไปรถ–เรือรอบถัดไปที่มีที่นั่ง ฟรี",
      "If that flight is delayed and you miss the boat, we move you to the next van and boat with seats, free.",
    ),
    t(
      `ถ้าไม่มีรอบในวันนั้นแล้ว เราจองเรือเช้าวันถัดไปให้ และจัดหาหรือคืนค่าที่พัก 1 คืนใกล้ท่าเรือปากบารา (ไม่เกิน ${cap} ต่อห้อง เก็บใบเสร็จไว้) ฟรี`,
      `If there are no more boats that day, we book the next-morning boat and arrange or reimburse one night near Pak Bara pier (up to ${cap} per room, keep the receipt), free.`,
    ),
  ];

  const notCovered = [
    t("เที่ยวบินที่ลงตามตารางหลังเวลาตัดรับ", "Flights scheduled to land after the cutoff"),
    t("การเปลี่ยนเที่ยวบินเอง หรือไม่มาตามนัด", "Flight changes you make yourself, or not showing up"),
    t("เงินชดเชยอื่น นอกจากค่าที่พักข้างบน", "Any other cash payout beyond the room above"),
    t(
      "ตั๋วเครื่องบิน ค่าเปลี่ยนเที่ยวบิน หรือตั๋วใหม่ ไม่ว่ากรณีใด SEATOO ไม่ได้ขายตั๋วเครื่องบิน",
      "Flight tickets, flight changes or replacement tickets, in any case. SEATOO doesn't sell flights.",
    ),
    t(
      "งดเดินเรือเพราะคลื่นลม (เหตุสุดวิสัย): เราเลื่อนรอบรถ–เรือให้ฟรี และช่วยหาที่พักใกล้ท่าเรือ แต่คุณจ่ายค่าที่พักเอง ถ้าไม่อยากเลื่อนรอบ เราคืนเงินเต็มจำนวน",
      "Sailings suspended for weather (force majeure): we rebook the van and boat for free and help you find a room near the pier, but you pay for the room. If you'd rather not rebook, we refund you in full.",
    ),
  ];

  return (
    <SiteShell>
      <PageHero
        compact
        image="/images/exp-longtail.jpg"
        imageAlt={t("เรือหางยาวจอดในน้ำทะเลใส", "A longtail boat in clear water")}
        kicker={label("guarantee.name", lang)}
        title={t("เครื่องดีเลย์จนตกเรือ เราพาคุณไปถึงเกาะ", "Delayed flight? We still get you to the island")}
        lead={t("สรุปสั้น ๆ ฉบับเต็มอยู่ในเงื่อนไขการให้บริการ", "The short version. The full wording is in our Terms.")}
      />

      <div className={`mx-auto max-w-3xl space-y-12 px-4 sm:px-6 ${SECTION_Y}`}>
        <section aria-labelledby="covered" data-testid="guarantee-covered">
          <h2 id="covered" className={`${TYPE.h2} text-slate-900`}>
            {t("ครอบคลุมอะไร", "What's covered")}
          </h2>
          <ul className="mt-4 space-y-3">
            {covered.map((c) => (
              <li key={c} className={`flex gap-3 ${TYPE.small} text-slate-700`}>
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden />
                {c}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="not-covered" data-testid="guarantee-not-covered">
          <h2 id="not-covered" className={`${TYPE.h2} text-slate-900`}>
            {t("ไม่ครอบคลุม", "What's not covered")}
          </h2>
          <ul className="mt-4 space-y-3">
            {notCovered.map((n) => (
              <li key={n} className={`flex gap-3 ${TYPE.small} text-slate-700`}>
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden />
                {n}
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="claim" className="rounded-2xl bg-linen p-6">
          <h2 id="claim" className={`${TYPE.h2} text-slate-900`}>
            {t("ต้องทำอะไรไหม", "How to claim")}
          </h2>
          <p className={`${TYPE.small} mt-2 text-slate-700`}>
            {t(
              "ไม่ต้องยื่นเรื่อง เราติดตามเที่ยวบินที่คุณระบุตอนจอง ถ้าดีเลย์ เราแจ้งรอบใหม่ทาง WhatsApp และในหน้าตั๋ว ถ้ายังไม่ได้ข้อความ ทักเราทาง WhatsApp",
              "Nothing to file. We follow the flight you gave us at booking. If it's delayed, we send your new boat on WhatsApp and on your ticket page. No message yet? Ask us on WhatsApp.",
            )}
          </p>
          <a
            href={SUPPORT_WHATSAPP}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition hover:bg-white/70"
          >
            <MessageCircle className="h-4 w-4" aria-hidden />
            {label("action.ask_whatsapp", lang)}
          </a>
        </section>

        <p className={`${TYPE.small} text-slate-600`}>
          {t("หน้านี้เป็นฉบับสรุป ถ้ามีข้อแตกต่าง ให้ถือตามเงื่อนไขการให้บริการ", "This page is a summary. If anything differs, the Terms apply.")}{" "}
          <Link href="/terms" className="inline-flex items-center gap-1 font-semibold text-brand-800 underline underline-offset-4">
            {t("อ่านเงื่อนไขฉบับเต็ม", "Read the full Terms")}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        </p>
      </div>
    </SiteShell>
  );
}
