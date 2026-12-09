import { label } from "@seatoo/design-tokens";
import Link from "next/link";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { PRODUCT } from "@/components/website/marketing";
import { SUPPORT_PHONE } from "@seatoo/domain/catalog";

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
  const { t } = await getT();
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
            <li>
              <strong>{t("ยกเลิกฟรีล่วงหน้า 48 ชั่วโมง:", "Free cancellation up to 48 hours before:")}</strong>{" "}
              {t(
                "ผู้เดินทางสามารถยกเลิกหรือเปลี่ยนแปลงวันเดินทางได้โดยไม่มีค่าธรรมเนียมหากแจ้งล่วงหน้าอย่างน้อย 48 ชั่วโมงก่อนเวลาออกเดินทาง เงินคืนจะโอนกลับผ่านช่องทางเดิมภายใน 3–5 วันทำการ",
                "You can cancel or change your travel date at no charge if you tell us at least 48 hours before departure. Refunds go back to the original payment method within 3–5 business days.",
              )}
            </li>
            <li>
              <strong>{t(`${label("guarantee.name", "th")} (กรณีเที่ยวบินล่าช้า):`, `${label("guarantee.name", "en")} (flight delays):`)}</strong>{" "}
              {t(
                `ใช้กับการจองที่ระบุเที่ยวบินขาเข้าสนามบินหาดใหญ่ (HDY) ซึ่งมีเวลาลงจอดตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง หากเที่ยวบินดังกล่าวล่าช้าจนไม่ทันเรือรอบที่จองไว้ SEATOO จะจัดเลื่อนรถ–เรือไปรอบถัดไปที่มีที่นั่ง และหากไม่มีรอบในวันเดียวกัน จะจัดเรือรอบเช้าวันถัดไปพร้อมที่พักพาร์ทเนอร์ใกล้ท่าเรือ 1 คืน (วงเงินไม่เกิน ${cap} ต่อห้อง) โดยไม่มีค่าใช้จ่ายเพิ่ม`,
                `Applies to bookings that name an inbound flight to Hat Yai airport (HDY) scheduled to land by the connection cutoff shown at booking. If that flight is delayed and you miss the booked boat, SEATOO moves you to the next van and boat with seats; if there are none the same day, we book the next-morning boat plus one night at a partner stay near the pier (up to ${cap} per room), at no extra cost.`,
              )}
            </li>
            <li>
              <strong>{t("ลักษณะของการรับประกัน:", "Nature of the guarantee:")}</strong>{" "}
              {t(
                `${label("guarantee.name", "th")} เป็นบริการจัดหาการเดินทางและที่พักทดแทนที่รวมอยู่ในค่าบริการ ไม่ใช่ประกันภัย และไม่มีการจ่ายเงินสดชดเชย ไม่ครอบคลุมเที่ยวบินที่ลงจอดตามตารางหลังเวลาตัดรับ การเปลี่ยนเที่ยวบินโดยผู้เดินทางเอง หรือกรณีที่ผู้เดินทางไม่มาตามนัด`,
                `The ${label("guarantee.name", "en")} is an in-kind service (replacement transport and accommodation) included in the price. It is not insurance and there is no cash compensation. It does not cover flights scheduled to land after the cutoff, flight changes you make yourself, or no-shows.`,
              )}
            </li>
            <li>
              <strong>{t("มาตรฐานเวลาขากลับ:", "Return connection cutoff:")}</strong>{" "}
              {t(
                "เรือสปีดโบ๊ทขากลับจากเกาะหลีเป๊ะรอบ 09:30 น. รองรับเฉพาะเที่ยวบินขาออกจากสนามบินหาดใหญ่ (HDY) ตั้งแต่ 15:30 น. เป็นต้นไป (รอบ 11:30 น. ≥ 17:30 น. · รอบ 13:30 น. ≥ 19:30 น.) ทั้งนี้เงื่อนไขการรับประกันไม่ครอบคลุมค่าตั๋วเครื่องบินใบใหม่กรณีเกิดเหตุสุดวิสัยหรือสภาพอากาศแปรปรวน",
                "The 09:30 return speedboat from Koh Lipe supports HDY departing flights at 15:30 or later (11:30 boat → ≥ 17:30 · 13:30 boat → ≥ 19:30). Our guarantee does not cover replacement airline tickets in the event of force majeure or severe weather.",
              )}
            </li>
            <li>
              <strong>{t("เหตุสุดวิสัยและประกาศงดเดินเรือ:", "Force majeure and sailing suspensions:")}</strong>{" "}
              {t(
                "หากกรมเจ้าท่าหรือหน่วยงานราชการประกาศงดเดินเรือเนื่องจากคลื่นลมแรง พายุ หรือเหตุสุดวิสัยอื่น เจ้าหน้าที่ SEATOO จะประสานงานเลื่อนรอบรถ–เรือให้โดยไม่คิดค่าบริการเพิ่ม และช่วยจัดหาที่พักในราคาพาร์ทเนอร์ โดยผู้เดินทางเป็นผู้ชำระค่าที่พักเอง",
                "If the Marine Department or another authority suspends sailings because of high waves, storms or other force majeure, a SEATOO Host rebooks your van and boat at no extra charge and helps you find a room at partner rates; you pay for the accommodation yourself.",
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

        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">{t("ติดต่อฝ่ายดูแลลูกค้า Seatoo Co., Ltd.", "Contact Seatoo Co., Ltd. customer care")}</p>
          <p className="mt-1">
            {t("โทรศัพท์:", "Phone:")}{" "}
            <a href={`tel:${SUPPORT_PHONE}`} className="font-semibold text-brand-700 underline">
              {SUPPORT_PHONE}
            </a>{" "}
            {t("(ทุกวัน 06:30 – 21:00 น.)", "(daily 06:30 – 21:00)")} ·{" "}
            <Link href="/privacy" className="font-semibold text-brand-700 underline">
              {t("อ่านนโยบายคุ้มครองข้อมูลส่วนบุคคล", "Read our privacy policy (PDPA)")}
            </Link>
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
