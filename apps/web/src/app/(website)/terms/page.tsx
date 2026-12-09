import { label } from "@seatoo/design-tokens";
import Link from "next/link";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { PRODUCT } from "@/components/website/marketing";
import { SUPPORT_PHONE } from "@seatoo/domain/contact";
import { LegalContact, REFUND_START_BUSINESS_DAYS } from "@/components/website/legal-company";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { lang, t } = await getT();
  return {
    title: t("เงื่อนไขการให้บริการและนโยบายการคืนเงิน", "Terms & Cancellation Policy"),
    description: t(
      `เงื่อนไขการจอง ยกเลิกฟรีล่วงหน้า 48 ชั่วโมง ${label("guarantee.name", lang)} เหตุสุดวิสัย สิ่งที่รวมในราคา และข้อกำหนดกรมเจ้าท่า`,
      `Booking terms, 48-hour free cancellation, the ${label("guarantee.name", lang)}, force majeure, what's included, and Marine Department boarding rules.`,
    ),
  };
}

/**
 * Source of truth for the guarantee wording. /guarantee is a plain-language
 * summary of section 1 — keep both in sync. Numbers come from @seatoo/domain via PRODUCT.
 */
export default async function TermsPage() {
  const { lang, t } = await getT();
  const cap = `฿${PRODUCT.overnightCapThb.toLocaleString()}`;

  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">{t("กฎหมายและนโยบาย", "Legal & Policies")}</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
            {t("เงื่อนไขการให้บริการและนโยบายการคืนเงิน", "Terms of Service & Cancellation Policy")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t(
              `เงื่อนไขการให้บริการ, ${label("guarantee.name", "th")} และนโยบายการยกเลิก`,
              `Terms of Service, ${label("guarantee.name", "en")} & Cancellation Policy`,
            )}
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">
            {t("1. นโยบายการยกเลิกและคืนเงิน", "1. Cancellation, refunds and the guarantee")}
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li data-testid="terms-cancel-free">
              <strong>{t("ยกเลิกฟรีล่วงหน้า 48 ชั่วโมง:", "Free cancellation up to 48 hours before:")}</strong>{" "}
              {t(
                `แจ้งยกเลิกทาง WhatsApp หรือโทร ${SUPPORT_PHONE} อย่างน้อย 48 ชั่วโมงก่อนเวลารถออกจากสนามบิน เราคืนเงินเต็มจำนวนโดยไม่มีค่าธรรมเนียม เข้าช่องทางที่คุณชำระ ทีมจะเริ่มทำรายการคืนเงินภายใน ${REFUND_START_BUSINESS_DAYS} วันทำการหลังได้รับแจ้ง และเงินจะเข้าบัญชีตามระยะเวลาของธนาคารหรือผู้ออกบัตร (โดยทั่วไป 5–10 วันทำการ)`,
                `Message us on WhatsApp or call ${SUPPORT_PHONE} at least 48 hours before the van leaves the airport and we refund you in full, with no fee, to the way you paid. We start the refund within ${REFUND_START_BUSINESS_DAYS} business days of hearing from you; your bank or card issuer then usually takes 5–10 business days to show it.`,
              )}
            </li>
            <li data-testid="terms-cancel-late">
              <strong>{t("ยกเลิกน้อยกว่า 48 ชั่วโมง หรือไม่มาตามนัด:", "Less than 48 hours before, or no-show:")}</strong>{" "}
              {t(
                "ไม่คืนเงิน ยกเว้นกรณีต่อไปนี้ ซึ่งเราคืนเงินเต็มจำนวนตามขั้นตอนเดียวกับด้านบน",
                "no refund, except in these cases, which we refund in full in the same way as above:",
              )}
              <ul className="mt-1 list-[circle] space-y-1 pl-5">
                <li>
                  {t("เหตุจากฝั่ง SEATOO เช่น เราจัดรถหรือเรือให้คุณไม่ได้", "Something on our side, for example we can't provide your van or boat")}
                </li>
                <li>
                  {t(
                    `เที่ยวบินที่เข้าเงื่อนไข${label("guarantee.name", "th")}ล่าช้า และเราจัดรอบทดแทนให้ไม่ได้`,
                    `An eligible flight under the ${label("guarantee.name", "en")} is delayed and we can't arrange a replacement trip`,
                  )}
                </li>
                <li>{t("มีประกาศงดเดินเรือ และคุณเลือกไม่เลื่อนรอบ", "Sailings are suspended and you choose not to rebook")}</li>
                <li>
                  {t(
                    "คุณชำระเงินซ้ำ หรือชำระหลังหมดเวลาจนเราจัดรถไม่ทัน เราคืนเงินส่วนนั้นเต็มจำนวน",
                    "You paid twice, or paid after the time ran out and we couldn't arrange your van: we refund that payment in full",
                  )}
                </li>
              </ul>
            </li>
            <li data-testid="terms-change-date">
              <strong>{t("เปลี่ยนวันเดินทาง:", "Changing your date:")}</strong>{" "}
              {t(
                "ยกเลิกแล้วจองใหม่ตามเงื่อนไขด้านบน (ยังเปลี่ยนวันในระบบไม่ได้)",
                "cancel and book again under the rules above (date changes aren't available yet).",
              )}
            </li>
            <li data-testid="terms-guarantee">
              <strong>{t(`${label("guarantee.name", "th")} (กรณีเที่ยวบินล่าช้า):`, `${label("guarantee.name", "en")} (flight delays):`)}</strong>{" "}
              {t(
                `ใช้กับการจองเส้นทางหาดใหญ่ → เกาะหลีเป๊ะ ที่ระบุเที่ยวบินขาเข้าสนามบินหาดใหญ่ (HDY) ซึ่งมีเวลาลงจอดตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง หากเที่ยวบินดังกล่าวล่าช้าจนไม่ทันเรือรอบที่จองไว้ SEATOO จะจัดเลื่อนรถ–เรือไปรอบถัดไปที่มีที่นั่ง หากไม่มีรอบในวันเดียวกัน เราจองเรือรอบเช้าวันถัดไปให้ และจัดหาหรือคืนค่าที่พัก 1 คืนใกล้ท่าเรือปากบารา ไม่เกิน ${cap} ต่อห้อง (เก็บใบเสร็จไว้) โดยไม่มีค่าใช้จ่ายเพิ่ม`,
                `Applies to Hat Yai → Koh Lipe bookings that name an inbound flight to Hat Yai airport (HDY) scheduled to land by the connection cutoff shown at booking. If that flight is delayed and you miss the booked boat, SEATOO moves you to the next van and boat with seats. If there are none the same day, we book the next-morning boat and arrange or reimburse one night near Pak Bara pier, up to ${cap} per room (keep the receipt), at no extra cost.`,
              )}
            </li>
            <li>
              <strong>{t("ลักษณะของการรับประกัน:", "Nature of the guarantee:")}</strong>{" "}
              {t(
                `${label("guarantee.name", "th")} เป็นบริการจัดการเดินทางทดแทนที่รวมอยู่ในค่าบริการ ไม่ใช่ประกันภัย และไม่มีการจ่ายเงินชดเชยอื่นนอกจากค่าที่พักตามข้อด้านบน ไม่ครอบคลุมเที่ยวบินที่ลงจอดตามตารางหลังเวลาตัดรับ การเปลี่ยนเที่ยวบินโดยผู้เดินทางเอง หรือกรณีที่ผู้เดินทางไม่มาตามนัด`,
                `The ${label("guarantee.name", "en")} is a replacement-travel service included in the price. It is not insurance, and there is no cash compensation beyond the room above. It does not cover flights scheduled to land after the cutoff, flight changes you make yourself, or no-shows.`,
              )}
            </li>
            <li>
              <strong>{t("เวลาขากลับ:", "Return timing:")}</strong>{" "}
              {t(
                "เรือขากลับจากเกาะหลีเป๊ะรอบ 09:30 น. ทันเที่ยวบินออกจากหาดใหญ่ตั้งแต่ 15:30 น. (รอบ 11:30 น. → ตั้งแต่ 17:30 น. · รอบ 13:30 น. → ตั้งแต่ 19:30 น.) เลือกรอบเรือให้ทันเที่ยวบินของคุณ",
                "The 09:30 boat from Koh Lipe makes HDY flights from 15:30 (11:30 → from 17:30 · 13:30 → from 19:30). Pick the boat that fits your flight.",
              )}
            </li>
            <li data-testid="terms-flights">
              <strong>{t("ตั๋วเครื่องบิน:", "Flights:")}</strong>{" "}
              {t(
                "SEATOO ไม่ได้ขายตั๋วเครื่องบิน และไม่รับผิดชอบค่าตั๋วเครื่องบิน ค่าเปลี่ยนเที่ยวบิน หรือค่าตั๋วใหม่ ไม่ว่ากรณีใด แนะนำให้ซื้อประกันการเดินทางเอง",
                "SEATOO doesn't sell flights and doesn't pay for flight tickets, changes or replacement tickets in any case. We suggest your own travel insurance.",
              )}
            </li>
            <li>
              <strong>{t("เหตุสุดวิสัยและประกาศงดเดินเรือ:", "Force majeure and sailing suspensions:")}</strong>{" "}
              {t(
                "หากกรมเจ้าท่าหรือหน่วยงานราชการประกาศงดเดินเรือเนื่องจากคลื่นลมแรง พายุ หรือเหตุสุดวิสัยอื่น ทีม SEATOO จะเลื่อนรอบรถ–เรือให้โดยไม่คิดค่าบริการเพิ่ม และช่วยหาที่พักใกล้ท่าเรือ โดยผู้เดินทางเป็นผู้ชำระค่าที่พักเอง ถ้าคุณไม่ต้องการเลื่อนรอบ เราคืนเงินเต็มจำนวน",
                "If the Marine Department or another authority suspends sailings because of high waves, storms or other force majeure, the SEATOO team rebooks your van and boat at no extra charge and helps you find a room near the pier; you pay for the room yourself. If you'd rather not rebook, we refund you in full.",
              )}
            </li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">
            {t("2. สิ่งที่รวมในราคา ค่าธรรมเนียมอุทยาน และข้อกำหนดกรมเจ้าท่า", "2. What's included, park fee and Marine Department rules")}
          </h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              {t(
                `ราคา ฿${PRODUCT.priceThb.toLocaleString()} ต่อคน ไป–กลับ รวมรถตู้รับที่ Gate 4 สนามบินหาดใหญ่ ↔ ท่าเรือปากบารา, สปีดโบ๊ทปากบารา ↔ เกาะหลีเป๊ะ, เรือหางยาวส่งหน้าหาดจากโป๊ะ (50฿/คน รวมในราคา), ค่าเข้าท่าเรือ, กระเป๋าเดินทาง และเจ้าหน้าที่ SEATOO ที่ท่าเรือปากบารา ไม่มีค่าใช้จ่ายแอบแฝงอื่น`,
                `The price of ฿${PRODUCT.priceThb.toLocaleString()} per person, round trip, includes the van at Hat Yai airport Gate 4 ↔ Pak Bara pier, the speedboat between Pak Bara and Koh Lipe, the pontoon beach longtail (฿50/pax, included), the pier fee, your luggage, and a SEATOO Host at Pak Bara pier. There are no other hidden charges.`,
              )}
            </li>
            <li>
              {t(
                `ไม่รวมค่าธรรมเนียมอุทยานแห่งชาติตะรุเตา (คนไทย ฿${PRODUCT.parkFeeThaiThb} / ชาวต่างชาติ ฿${PRODUCT.parkFeeForeignThb} ต่อคน) ซึ่งเป็นค่าธรรมเนียมของหน่วยงานราชการ ผู้เดินทางชำระเองที่หน้างานตามอัตราจริงโดยไม่มีการบวกเพิ่ม และจะแสดงยอดให้เห็นก่อนชำระเงิน`,
                `Not included: the Tarutao National Park fee (Thai ฿${PRODUCT.parkFeeThaiThb} / foreign visitors ฿${PRODUCT.parkFeeForeignThb} per person). It is a government fee, paid by you on site at the official rate with no mark-up, and the amount is shown before you pay.`,
              )}
            </li>
            <li>
              {t(
                "ผู้โดยสารทุกคนต้องระบุชื่อ-นามสกุลจริงและเลขบัตรประชาชนหรือหมายเลขหนังสือเดินทางให้ตรงกับเอกสารตัวจริง เพื่อใช้ยื่นบัญชีรายชื่อผู้โดยสารต่อกรมเจ้าท่า",
                "Every passenger must give their real full name and national ID or passport number exactly as on the document. We use it for the passenger manifest filed with the Marine Department.",
              )}
            </li>
          </ul>
        </section>

        <LegalContact t={t} lang={lang} title={t("ติดต่อฝ่ายดูแลลูกค้า", "Contact customer care")}>
          <p className="mt-1">
            <Link href="/privacy" className="font-semibold text-brand-700 underline">
              {t("อ่านนโยบายคุ้มครองข้อมูลส่วนบุคคล", "Read our privacy policy (PDPA)")}
            </Link>
          </p>
        </LegalContact>
      </div>
    </SiteShell>
  );
}
