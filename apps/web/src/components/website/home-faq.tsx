"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";
import { CONCIERGE } from "@seatoo/domain/concierge";
import { OVERNIGHT_CAP_PER_ROOM } from "@seatoo/domain/guarantee";

const price = CONCIERGE.pricePerPerson.toLocaleString("en-US");
const cap = OVERNIGHT_CAP_PER_ROOM.toLocaleString("en-US");
const parkIntl = CONCIERGE.parkFeeIntlOnSite;
const parkThai = CONCIERGE.parkFeeThaiOnSite;

const FAQS = [
  {
    q: { th: `ราคา ${price} บาท รวมอะไรบ้าง?`, en: `What does the ฿${price} include?` },
    a: {
      th: `ราคาต่อคน ไป–กลับ รวมรถจากสนามบินหาดใหญ่ไปท่าเรือปากบารา เรือไปเกาะหลีเป๊ะ เรือหางยาวส่งหน้าหาด ค่าท่าเรือ กระเป๋า SEATOO Host ทุกจุดต่อ และขากลับ ไม่มีค่าใช้จ่ายแฝง ยกเว้นค่าธรรมเนียมอุทยานแห่งชาติตะรุเตาที่ชำระหน้างาน (ต่างชาติ ฿${parkIntl} / คนไทย ฿${parkThai})`,
      en: `It's per person, round trip: the van from Hat Yai airport to Pak Bara pier, the boat to Koh Lipe, the beach longtail, pier fee and luggage, a SEATOO Host at every hand-off, and the same back. No hidden extras — the only thing not included is the Tarutao National Park fee, paid on site (foreign visitors ฿${parkIntl} / Thai ฿${parkThai}).`,
    },
  },
  {
    q: { th: "ถ้าเที่ยวบินลงหาดใหญ่ดีเลย์ จะตกเรือไหม?", en: "What if my flight into Hat Yai is delayed?" },
    a: {
      th: `ถ้าเที่ยวบินเข้าเงื่อนไข (ลงจอดตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง) แล้วล่าช้าจนตกเรือ เราเลื่อนรถ–เรือรอบถัดไปให้ฟรี หรือจัดเรือเช้าวันถัดไปพร้อมที่พักพาร์ทเนอร์ใกล้ท่าเรือ 1 คืน (ไม่เกิน ฿${cap}/ห้อง) ดูรายละเอียดที่หน้า Seamless Arrival Guarantee`,
      en: `If your flight is eligible (scheduled to land by the connection cutoff shown at booking) and a delay makes you miss the boat, we rebook you on the next van and boat free — or the next-morning boat plus one night at a partner stay near the pier (up to ฿${cap}/room). See the Seamless Arrival Guarantee page.`,
    },
  },
  {
    q: { th: "ถ้าประกาศงดเดินเรือเพราะคลื่นลม?", en: "What if sailings are cancelled for weather?" },
    a: {
      th: "กรณีกรมเจ้าท่าประกาศงดเดินเรือ (เหตุสุดวิสัย) เราเลื่อนรอบรถ–เรือให้ฟรีและช่วยหาที่พักในราคาพาร์ทเนอร์ แต่ผู้เดินทางชำระค่าที่พักเอง",
      en: "If the Marine Department suspends sailings (force majeure), we rebook your van and boat free and help you find a room at partner rates — but the accommodation is paid by you.",
    },
  },
  {
    q: { th: "จองได้ที่ไหน?", en: "Where do I book?" },
    a: {
      th: "SEATOO ขายผ่านรีสอร์ตพาร์ทเนอร์บนเกาะหลีเป๊ะ มองหาลิงก์ SEATOO ในอีเมลยืนยันการจองห้องพักของคุณ",
      en: "SEATOO is sold through partner resorts on Koh Lipe. Look for the SEATOO link in your hotel confirmation email.",
    },
  },
  {
    q: { th: "ขากลับทำงานอย่างไร?", en: "How does the return trip work?" },
    a: {
      th: "เราส่งข้อความยืนยันเวลารับล่วงหน้า 24 ชั่วโมงทาง WhatsApp แล้วพาคุณจากเกาะกลับถึงสนามบินหาดใหญ่ โดยมี SEATOO Host ดูแลทุกจุดต่อเหมือนขาไป",
      en: "We confirm your pickup time on WhatsApp 24 hours ahead, then bring you from the island back to Hat Yai airport, with a SEATOO Host at each hand-off just like the way in.",
    },
  },
];

export function HomeFaq() {
  const { l } = useT();
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
      {FAQS.map((item, idx) => {
        const open = openIdx === idx;
        return (
          <div key={idx}>
            <button
              type="button"
              onClick={() => setOpenIdx(open ? null : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <span className="text-sm font-semibold text-slate-900 sm:text-base">{l(item.q)}</span>
              <ChevronDown className={cn("h-5 w-5 shrink-0 text-slate-400 transition", open && "rotate-180")} />
            </button>
            {open && (
              <div className="px-5 pb-4 text-sm leading-relaxed text-slate-600">{l(item.a)}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
