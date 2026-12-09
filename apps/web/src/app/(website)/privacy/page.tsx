import Link from "next/link";
import { SiteShell } from "@/components/shared/shell";
import { SUPPORT_PHONE } from "@seatoo/domain/catalog";

export const metadata = {
  title: "PDPA Privacy Policy",
  description: "Personal Data Protection Act (PDPA B.E. 2562) privacy policy for Seatoo Co., Ltd.",
};

export default function PrivacyPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">PDPA B.E. 2562</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-slate-900 sm:text-4xl">นโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)</h1>
          <p className="mt-1 text-sm text-slate-500">Personal Data Protection Policy · Seatoo Co., Ltd.</p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">1. ข้อมูลที่เราจัดเก็บ (Data We Collect)</h2>
          <p>
            Seatoo จัดเก็บเฉพาะข้อมูลที่จำเป็นต่อการเดินทางและการออกตั๋ว E-Ticket ได้แก่ ชื่อ-นามสกุล, เบอร์โทรศัพท์, อีเมล, หมายเลขเที่ยวบิน, และข้อมูลบัญชีผู้โดยสาร
            (เลขบัตรประชาชนหรือ Passport และสัญชาติ) สำหรับจัดทำบัญชีรายชื่อผู้โดยสาร (manifest) ยื่นต่อกรมเจ้าท่า
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">2. การเปิดเผยข้อมูลต่อผู้ให้บริการพาร์ทเนอร์</h2>
          <p>
            เราส่งต่อข้อมูลที่จำเป็นในขอบเขตจำกัดให้แก่ผู้ให้บริการที่เกี่ยวข้องกับทริปของคุณเท่านั้น ได้แก่ ผู้ให้บริการรถตู้รับส่งสนามบินพาร์ทเนอร์
            (เฉพาะชื่อแรกและจำนวนผู้โดยสารตามหลัก Data Minimisation), เคาน์เตอร์ท่าเรือปากบารา, ผู้ประกอบการสปีดโบ๊ท/เรือหางยาว, รีสอร์ทปลายทาง
            และหน่วยงานราชการตามที่กฎหมายกำหนด (กรมเจ้าท่าและกรมอุทยานแห่งชาติฯ) โดยไม่มีการจำหน่ายข้อมูลให้บุคคลภายนอก
          </p>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">3. สิทธิของเจ้าของข้อมูล (Your PDPA Rights)</h2>
          <p>
            ภายใต้ พ.ร.บ. คุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) คุณมีสิทธิขอเข้าถึง ขอรับสำเนา ขอแก้ไข
            หรือขอลบข้อมูลส่วนบุคคลของคุณได้ทุกเมื่อหลังจากสิ้นสุดภาระผูกพันตามกฎหมายและบัญชีภาษี
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">เจ้าหน้าที่คุ้มครองข้อมูลส่วนบุคคล (DPO)</p>
          <p className="mt-1">
            อีเมล: <span className="font-mono font-semibold text-slate-900">privacy@seatoo.co</span> · โทร:{" "}
            <a href={`tel:${SUPPORT_PHONE}`} className="font-semibold text-brand-700 underline">
              {SUPPORT_PHONE}
            </a>{" "}
            ·{" "}
            <Link href="/terms" className="font-semibold text-brand-700 underline">
              ดูเงื่อนไขการให้บริการ
            </Link>
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
