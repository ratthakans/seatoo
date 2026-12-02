import Link from "next/link";
import { SiteShell } from "@/components/shared/shell";
import { SUPPORT_PHONE, TAT_LICENSE } from "@seatoo/domain/catalog";

export const metadata = {
  title: "Terms & Cancellation Policy — Seatoo",
  description: "Booking terms, 48-hour free cancellation, weather guarantee, and Marine Department boarding rules.",
};

export default function TermsPage() {
  return (
    <SiteShell>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 space-y-8">
        <div className="border-b border-slate-200 pb-6">
          <p className="text-xs font-bold uppercase tracking-widest text-brand-700">Legal & Policies</p>
          <h1 className="mt-2 font-serif text-3xl font-bold text-slate-900 sm:text-4xl">
            เงื่อนไขการให้บริการและนโยบายการคืนเงิน
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Terms of Service, Weather Guarantee & Cancellation Policy · TAT License {TAT_LICENSE}
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">1. นโยบายการยกเลิกและคืนเงิน (Cancellation & Refunds)</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>ยกเลิกฟรีล่วงหน้า 48 ชั่วโมง:</strong> ผู้เดินทางสามารถยกเลิกหรือเปลี่ยนแปลงวันเดินทางได้โดยไม่มีค่าธรรมเนียมหากแจ้งล่วงหน้าอย่างน้อย 48 ชั่วโมงก่อนเวลาออกเดินทาง เงินคืนจะโอนกลับผ่านช่องทางเดิมภายใน 3–5 วันทำการ
            </li>
            <li>
              <strong>กรณีสภาพอากาศและประกาศกรมเจ้าท่า (Weather Guarantee):</strong> หากกรมเจ้าท่าประกาศงดเดินเรือเนื่องจากคลื่นลมแรง (Red Sea Advisory) Seatoo คืนเงินเต็มจำนวน 100% หรือจัดเลื่อนรอบรถ-เรือและที่พักให้ฟรีทันที
            </li>
            <li>
              <strong>ประกันเลื่อนรอบเมื่อเที่ยวบินล่าช้า (Flight Delay Protection):</strong> หากเที่ยวบินขาเข้าสนามบินหาดใหญ่ (HDY) ล่าช้า ระบบจะประสานงานรถ Hong Move EV และสปีดโบ๊ทรอบถัดไปให้โดยไม่คิดค่าบริการเพิ่ม
            </li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">2. ข้อกำหนดกรมเจ้าท่าและค่าธรรมเนียมอุทยานแห่งชาติ</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              ผู้โดยสารทุกคนต้องระบุชื่อ-นามสกุลจริงและเลขบัตรประชาชนหรือหมายเลขหนังสือเดินทาง (Passport) ให้ตรงกับเอกสารตัวจริง เพื่อใช้ยื่นบัญชีรายชื่อผู้โดยสาร (Passenger Manifest) ต่อกรมเจ้าท่าและทำประกันอุบัติเหตุทางน้ำ
            </li>
            <li>
              ค่าธรรมเนียมอุทยานแห่งชาติตะรุเตา (คนไทย ฿40 / ต่างชาติ ฿200) และค่าเข้าท่าเรือปากบารา (฿20) เรียกเก็บตามอัตราจริงของหน่วยงานราชการโดยไม่มีการบวกเพิ่ม เพื่ออำนวยความสะดวกผ่านช่องทาง Fast-Track
            </li>
          </ul>
        </section>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">3. กติกาการหารค่าเรือ (Split Boat Charter)</h2>
          <p>
            ผู้ร่วมทริปทุกคนต้องชำระส่วนแบ่งให้ครบก่อนวันเดินทางอย่างน้อย 24 ชั่วโมง หากมีที่ว่างคงเหลือ ผู้จัดทริปสามารถชำระส่วนต่างหรือเปลี่ยนเป็นทริปร่วม (Join Trip) ได้โดยไม่มีค่าปรับ
          </p>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-700">
          <p className="font-semibold text-slate-900">ติดต่อฝ่ายดูแลลูกค้า Seatoo Co., Ltd.</p>
          <p className="mt-1">
            โทรศัพท์: <a href={`tel:${SUPPORT_PHONE}`} className="font-semibold text-brand-700 underline">{SUPPORT_PHONE}</a> (ทุกวัน 06:30 – 21:00 น.) ·{" "}
            <Link href="/privacy" className="font-semibold text-brand-700 underline">อ่านนโยบายคุ้มครองข้อมูลส่วนบุคคล (PDPA)</Link>
          </p>
        </section>
      </div>
    </SiteShell>
  );
}
