"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useT } from "@/components/shared/providers";
import { cn } from "@/components/shared/ui";

const FAQS = [
  {
    q: { th: "ถ้าเที่ยวบินลงหาดใหญ่ดีเลย์ จะตกเรือไหม?", en: "What if my flight into Hat Yai is delayed?" },
    a: {
      th: "ระบบซิงค์กับเวลาเครื่องลงจริง หากเลือกความคุ้มครองเที่ยวบินดีเลย์ ทีมงานจะเลื่อนรอบรถตู้และสปีดโบ๊ทให้ใหม่โดยไม่มีค่าใช้จ่ายเพิ่มเติม",
      en: "We monitor your flight arrival. With Flight Delay Protection, we automatically move you onto the next van and speedboat at no extra cost.",
    },
  },
  {
    q: { th: "ต้องพกเงินสดจ่ายค่าท่าเรือหรือค่าโป๊ะเพิ่มไหม?", en: "Do I need cash for pier or pontoon fees?" },
    a: {
      th: "ไม่ต้องครับ ค่าธรรมเนียมท่าเรือปากบารา ค่าโป๊ะกลางทะเล และเรือหางยาวส่งถึงหน้าหาดรวมอยู่ในบัตรผ่าน 1-QR แล้ว",
      en: "No. Pak Bara pier entry, floating pontoon fee and the longtail transfer to your resort beach are all covered on your single QR ticket.",
    },
  },
  {
    q: { th: "ลิงก์หารค่าเรือกับเพื่อนทำงานอย่างไร?", en: "How does Split Boat Payment work?" },
    a: {
      th: "เมื่อเลือกเหมาเรือหางยาวหรือเรือคาตามารัน สามารถเปิดโหมดหารค่าเรือแล้วจ่ายเฉพาะส่วนของคุณ ระบบจะสร้างลิงก์ให้เพื่อนกดจ่ายส่วนของตัวเองแยกบิลได้ทันที",
      en: "Enable split payment on any private longtail or catamaran, pay only your share today, and send the link so each friend pays their own share directly.",
    },
  },
  {
    q: { th: "จองห้องพักกับรีสอร์ทเองแล้ว จองเฉพาะรถ-เรือได้ไหม?", en: "Can I book transfers only if I already booked my hotel?" },
    a: {
      th: "ได้ครับ สามารถเลือกจองเฉพาะรถตู้ สปีดโบ๊ท เรือส่งหน้าหาด และเช่าอุปกรณ์ดำน้ำได้ โดยระบุชื่อรีสอร์ทเพื่อให้เรือส่งตรงหน้าหาดที่พัก",
      en: "Yes. Book transfers, gear rental or day trips independently and specify your resort so our longtail drops you right on its beach.",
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
