"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { thb } from "@seatoo/domain/format";
import { OVERNIGHT_CAP_PER_ROOM } from "@seatoo/domain/guarantee";
import { useT } from "@/components/shared/providers";

/** Seamless Arrival Guarantee summary — wording follows the Terms page. */
export function GuaranteeNote() {
  const { t } = useT();
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900">
        <ShieldCheck className="h-4 w-4 text-emerald-600" /> {t("การันตีถึงเกาะ", "Seamless Arrival Guarantee")}
      </h2>
      <p>
        {t(
          "ใช้กับเที่ยวบินที่ลงหาดใหญ่ตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง หากเที่ยวบินล่าช้าจนไม่ทันเรือ เราจะเลื่อนรถ–เรือไปรอบถัดไปที่มีที่นั่ง และถ้าไม่มีรอบในวันเดียวกัน จะจัดเรือรอบเช้าวันถัดไปพร้อมที่พักพาร์ทเนอร์ใกล้ท่าเรือ 1 คืน",
          "Applies to flights scheduled to land at Hat Yai by the cutoff shown when you book. If the flight is delayed and you miss the boat, we move you to the next boat with seats; if there is none that day, we arrange the next morning's boat plus one night at a partner hotel near the pier",
        )}{" "}
        {t(
          `(ไม่เกิน ${thb(OVERNIGHT_CAP_PER_ROOM)} ต่อห้อง) โดยไม่มีค่าใช้จ่ายเพิ่ม`,
          `(up to ${thb(OVERNIGHT_CAP_PER_ROOM)} per room), at no extra cost.`,
        )}
      </p>
      <p className="text-xs text-slate-500">
        {t(
          "เป็นบริการทดแทนที่รวมอยู่ในราคา ไม่ใช่ประกันภัย และไม่มีการจ่ายเงินสดชดเชย กรณีเหตุสุดวิสัยหรือประกาศงดเดินเรือ เราเลื่อนรอบรถ–เรือให้ฟรี แต่ผู้เดินทางชำระค่าที่พักเอง",
          "It is an in-kind service included in the price — not insurance, and there is no cash compensation. In force majeure (e.g. boats suspended by the authorities) we rebook the van and boat for free, but guests pay for their own accommodation.",
        )}{" "}
        <Link href="/terms" className="font-medium text-brand-800 underline">
          {t("อ่านข้อกำหนด", "Read the terms")}
        </Link>
      </p>
    </section>
  );
}
