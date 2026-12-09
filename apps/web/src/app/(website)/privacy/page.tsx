import Link from "next/link";
import { getT } from "@/lib/session";
import { SiteShell } from "@/components/shared/shell";
import { SUPPORT_PHONE } from "@seatoo/domain/catalog";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const { t } = await getT();
  return {
    title: t("นโยบายคุ้มครองข้อมูลส่วนบุคคล", "Privacy policy"),
    description: t(
      "นโยบายคุ้มครองข้อมูลส่วนบุคคลของ Seatoo Co., Ltd. ตาม พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562",
      "Seatoo Co., Ltd. privacy policy under Thailand's Personal Data Protection Act B.E. 2562 (PDPA).",
    ),
  };
}

/**
 * W-5: one language per page. The Thai wording is unchanged in meaning (only the English asides were removed);
 * the English is a translation of it. Changes in meaning go through the owner, not the website team.
 */
export default async function PrivacyPage() {
  const { t } = await getT();
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl space-y-8 px-4 py-12 sm:px-6">
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">
            {t("พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562", "PDPA B.E. 2562")}
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
            {t("นโยบายคุ้มครองข้อมูลส่วนบุคคล", "Privacy policy")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">Seatoo Co., Ltd.</p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">{t("1. ข้อมูลที่เราจัดเก็บ", "1. Data we collect")}</h2>
          <p>
            {t(
              "Seatoo จัดเก็บเฉพาะข้อมูลที่จำเป็นต่อการเดินทางและการออกตั๋ว ได้แก่ ชื่อ-นามสกุล, เบอร์โทรศัพท์, อีเมล, หมายเลขเที่ยวบิน, และข้อมูลบัญชีผู้โดยสาร (เลขบัตรประชาชนหรือหนังสือเดินทาง และสัญชาติ) สำหรับจัดทำบัญชีรายชื่อผู้โดยสาร ยื่นต่อกรมเจ้าท่า",
              "Seatoo collects only the data needed for your trip and your ticket: full name, phone number, email, flight number, and passenger details (national ID or passport number, and nationality) for the passenger manifest filed with the Marine Department.",
            )}
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">
            {t("2. การเปิดเผยข้อมูลต่อผู้ให้บริการพาร์ทเนอร์", "2. Sharing data with partner operators")}
          </h2>
          <p>
            {t(
              "เราส่งต่อข้อมูลที่จำเป็นในขอบเขตจำกัดให้แก่ผู้ให้บริการที่เกี่ยวข้องกับทริปของคุณเท่านั้น ได้แก่ ผู้ให้บริการรถตู้รับส่งสนามบินพาร์ทเนอร์ (เฉพาะชื่อแรกและจำนวนผู้โดยสาร ตามหลักการใช้ข้อมูลเท่าที่จำเป็น), เคาน์เตอร์ท่าเรือปากบารา, ผู้ประกอบการสปีดโบ๊ท/เรือหางยาว, รีสอร์ทปลายทาง และหน่วยงานราชการตามที่กฎหมายกำหนด (กรมเจ้าท่าและกรมอุทยานแห่งชาติฯ) โดยไม่มีการจำหน่ายข้อมูลให้บุคคลภายนอก",
              "We share only the data needed, and only with the operators involved in your trip: our partner airport van operator (first name and number of passengers only, following data minimisation), the Pak Bara pier counter, the speedboat and longtail operators, your resort, and government agencies as required by law (the Marine Department and the Department of National Parks). We never sell your data to third parties.",
            )}
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">{t("3. สิทธิของเจ้าของข้อมูล", "3. Your rights")}</h2>
          <p>
            {t(
              "ภายใต้ พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 คุณมีสิทธิขอเข้าถึง ขอรับสำเนา ขอแก้ไข หรือขอลบข้อมูลส่วนบุคคลของคุณได้ทุกเมื่อหลังจากสิ้นสุดภาระผูกพันตามกฎหมายและบัญชีภาษี",
              "Under the Personal Data Protection Act B.E. 2562 (PDPA), you may ask to access, get a copy of, correct or delete your personal data at any time after our legal and tax-record obligations end.",
            )}
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">{t("เจ้าหน้าที่คุ้มครองข้อมูลส่วนบุคคล", "Data protection officer")}</p>
          <p className="mt-1">
            {t("อีเมล:", "Email:")} <span className="font-mono font-semibold text-slate-900">privacy@seatoo.co</span> · {t("โทร:", "Phone:")}{" "}
            <a href={`tel:${SUPPORT_PHONE}`} className="font-semibold text-brand-700 underline">
              {SUPPORT_PHONE}
            </a>{" "}
            ·{" "}
            <Link href="/terms" className="font-semibold text-brand-700 underline">
              {t("ดูเงื่อนไขการให้บริการ", "Terms of Service")}
            </Link>
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
