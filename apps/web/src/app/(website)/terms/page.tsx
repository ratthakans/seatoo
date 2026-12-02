import Link from "next/link";
import { SiteShell } from "@/components/shared/shell";
import { SUPPORT_PHONE, TAT_LICENSE } from "@seatoo/domain/catalog";

export const metadata = {
  title: "Terms & Cancellation Policy — Seatoo",
  description: "Booking terms, 48-hour free cancellation, Seamless Arrival Guarantee, force majeure policy, and Marine Department boarding rules.",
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
            Terms of Service, Seamless Arrival Guarantee & Cancellation Policy
            {TAT_LICENSE ? ` · TAT License ${TAT_LICENSE}` : ""}
          </p>
        </div>

        <section className="space-y-3 text-sm leading-relaxed text-slate-700">
          <h2 className="text-lg font-bold text-slate-900">1. นโยบายการยกเลิกและคืนเงิน (Cancellation & Refunds)</h2>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <strong>ยกเลิกฟรีล่วงหน้า 48 ชั่วโมง:</strong> ผู้เดินทางสามารถยกเลิกหรือเปลี่ยนแปลงวันเดินทางได้โดยไม่มีค่าธรรมเนียมหากแจ้งล่วงหน้าอย่างน้อย 48 ชั่วโมงก่อนเวลาออกเดินทาง เงินคืนจะโอนกลับผ่านช่องทางเดิมภายใน 3–5 วันทำการ
            </li>
            <li>
              <strong>Seamless Arrival Guarantee (กรณีเที่ยวบินล่าช้า):</strong> ใช้กับการจองที่ระบุเที่ยวบินขาเข้าสนามบินหาดใหญ่ (HDY) ซึ่งมีเวลาลงจอดตามตารางไม่เกินเวลาตัดรับ (Connection Cutoff) ที่แสดงตอนจอง หากเที่ยวบินดังกล่าวล่าช้าจนไม่ทันเรือรอบที่จองไว้ SEATOO จะจัดเลื่อนรถ–เรือไปรอบถัดไปที่มีที่นั่ง และหากไม่มีรอบในวันเดียวกัน จะจัดเรือรอบเช้าวันถัดไปพร้อมที่พักพาร์ทเนอร์ใกล้ท่าเรือ 1 คืน (วงเงินไม่เกิน ฿1,500 ต่อห้อง) โดยไม่มีค่าใช้จ่ายเพิ่ม
            </li>
            <li>
              <strong>ลักษณะของการรับประกัน:</strong> Seamless Arrival Guarantee เป็นบริการจัดหาการเดินทางและที่พักทดแทน (In-kind Service) ที่รวมอยู่ในค่าบริการ ไม่ใช่ประกันภัย และไม่มีการจ่ายเงินสดชดเชย ไม่ครอบคลุมเที่ยวบินที่ลงจอดตามตารางหลังเวลาตัดรับ การเปลี่ยนเที่ยวบินโดยผู้เดินทางเอง หรือกรณีที่ผู้เดินทางไม่มาตามนัด
            </li>
            <li>
              <strong>เหตุสุดวิสัยและประกาศงดเดินเรือ (Force Majeure):</strong> หากกรมเจ้าท่าหรือหน่วยงานราชการประกาศงดเดินเรือเนื่องจากคลื่นลมแรง พายุ หรือเหตุสุดวิสัยอื่น SEATOO Host จะประสานงานเลื่อนรอบรถ–เรือให้โดยไม่คิดค่าบริการเพิ่ม และช่วยจัดหาที่พักในราคาพาร์ทเนอร์ โดยผู้เดินทางเป็นผู้ชำระค่าที่พักเอง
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
