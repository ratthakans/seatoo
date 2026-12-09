"use client";

import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { label } from "@seatoo/design-tokens";
import { thb } from "@seatoo/domain/format";
import { OVERNIGHT_CAP_PER_ROOM } from "@seatoo/domain/guarantee";
import { useT } from "@/components/shared/providers";

/** Guarantee summary (W-5: name from tokens) — wording follows the Terms page. */
export function GuaranteeNote() {
  const { t, lang } = useT();
  return (
    <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700">
      <h2 className="flex items-center gap-2 font-semibold text-slate-900">
        <ShieldCheck className="h-4 w-4 text-emerald-600" /> {label("guarantee.name", lang)}
      </h2>
      <p>
        {t(
          "เส้นทางหาดใหญ่ → เกาะหลีเป๊ะ กับเที่ยวบินที่ลงตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง ถ้าดีเลย์จนตกเรือ เราย้ายคุณไปรถ–เรือรอบถัดไปที่มีที่นั่ง ถ้าไม่มีรอบในวันนั้นแล้ว เราจัดเรือเช้าวันถัดไปพร้อมที่พักพาร์ทเนอร์ใกล้ท่าเรือ 1 คืน",
          "Hat Yai → Koh Lipe, for flights scheduled to land by the cutoff shown when you book. If a delay makes you miss the boat, we move you to the next boat with seats. If there is none that day, we arrange the next-morning boat plus one night at a partner hotel near the pier",
        )}{" "}
        {t(
          `(ไม่เกิน ${thb(OVERNIGHT_CAP_PER_ROOM)} ต่อห้อง) โดยไม่มีค่าใช้จ่ายเพิ่ม`,
          `(up to ${thb(OVERNIGHT_CAP_PER_ROOM)} per room), at no extra cost.`,
        )}
      </p>
      <p className="text-xs text-slate-500">
        {t(
          "เราจัดรถ เรือ และที่พักให้แทน ไม่มีการจ่ายเงินชดเชย ถ้าประกาศงดเดินเรือ (เหตุสุดวิสัย) เราเลื่อนรอบรถ–เรือให้ฟรี แต่คุณจ่ายค่าที่พักเอง",
          "We arrange the van, boat and room for you; there is no cash payout. If sailings are suspended (force majeure), we rebook the van and boat for free, but you pay for the room.",
        )}{" "}
        <Link href="/terms" className="font-medium text-brand-800 underline">
          {t("อ่านเงื่อนไข", "Read the terms")}
        </Link>
      </p>
    </section>
  );
}
