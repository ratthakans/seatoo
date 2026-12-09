import { label } from "@seatoo/design-tokens";
import { CONCIERGE, RETURN_REMINDER_HOURS } from "@seatoo/domain/concierge";
import { OVERNIGHT_CAP_PER_ROOM } from "@seatoo/domain/guarantee";
import type { LText } from "@seatoo/domain/types";

/**
 * Home FAQ copy (V-11). Plain data so the client accordion (`HomeFaq`) and the server page's
 * FAQPage JSON-LD read the same words — what Google sees is exactly what the guest sees.
 * Every number comes from @seatoo/domain.
 */

const price = CONCIERGE.pricePerPerson.toLocaleString("en-US");
const cap = OVERNIGHT_CAP_PER_ROOM.toLocaleString("en-US");
const parkIntl = CONCIERGE.parkFeeIntlOnSite;
const parkThai = CONCIERGE.parkFeeThaiOnSite;

export interface FaqItem {
  q: LText;
  a: LText;
}

export const HOME_FAQS: FaqItem[] = [
  {
    q: { th: `ราคา ${price} บาท รวมอะไรบ้าง?`, en: `What does the ฿${price} include?` },
    a: {
      th: `ราคาต่อคน ไป–กลับ รวมรถจากสนามบินหาดใหญ่ไปท่าเรือปากบารา เรือไปเกาะหลีเป๊ะ เรือหางยาวส่งหน้าหาด ค่าท่าเรือ กระเป๋า และขากลับ — SEATOO Host ต้อนรับคุณที่ท่าเรือปากบารา และทีมงานอัปเดตคุณทาง WhatsApp ไม่มีค่าใช้จ่ายแฝง ยกเว้นค่าธรรมเนียมอุทยานแห่งชาติตะรุเตาที่ชำระหน้างาน (ต่างชาติ ฿${parkIntl} / คนไทย ฿${parkThai})`,
      en: `It's per person, round trip: the van from Hat Yai airport to Pak Bara pier, the boat to Koh Lipe, the beach longtail, pier fee and luggage, and the same back. A SEATOO Host welcomes you at Pak Bara pier, and the team updates you on WhatsApp. No hidden extras — the only thing not included is the Tarutao National Park fee, paid on site (foreign visitors ฿${parkIntl} / Thai ฿${parkThai}).`,
    },
  },
  {
    q: { th: "ค่าอุทยานรวมในราคาหรือยัง?", en: "Is the national park fee included?" },
    a: {
      th: `ยังไม่รวม ค่าธรรมเนียมอุทยานแห่งชาติตะรุเตาชำระเองหน้างาน (ต่างชาติ ฿${parkIntl} / คนไทย ฿${parkThai} ต่อคน)`,
      en: `No. The Tarutao National Park fee is paid by you on site (foreign visitors ฿${parkIntl} / Thai ฿${parkThai} per person).`,
    },
  },
  {
    q: { th: "ถ้าเที่ยวบินลงหาดใหญ่ดีเลย์ จะตกเรือไหม?", en: "What if my flight into Hat Yai is delayed?" },
    a: {
      th: `ถ้าเที่ยวบินเข้าเงื่อนไข (ลงจอดตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง) แล้วล่าช้าจนตกเรือ เราเลื่อนรถ–เรือรอบถัดไปให้ฟรี หรือจัดเรือเช้าวันถัดไปพร้อมที่พักพาร์ทเนอร์ใกล้ท่าเรือ 1 คืน (ไม่เกิน ฿${cap}/ห้อง) ดูรายละเอียดที่หน้า${label("guarantee.name", "th")}`,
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
    q: { th: "SEATOO ขายตั๋วเครื่องบินหรือห้องพักไหม?", en: "Do you sell flights or hotel rooms?" },
    a: {
      th: "ไม่ขาย คุณจองเที่ยวบินกับสายการบินและจองห้องกับรีสอร์ตเอง SEATOO ดูแลช่วงเดินทางจากสนามบินหาดใหญ่ถึงหน้าหาดบนเกาะหลีเป๊ะ และช่วยเช็กว่าเที่ยวบินของคุณทันเรือรอบไหน",
      en: "No. You book your flight with the airline and your room with the resort. SEATOO looks after the journey from Hat Yai airport to the beach on Koh Lipe, and helps you check which boat your flight makes.",
    },
  },
  {
    q: { th: "จองได้ที่ไหน?", en: "Where do I book?" },
    a: {
      th: "จองที่หน้า seatoo.co/book กรอกเที่ยวบินที่ลงหาดใหญ่และวันที่ เราเช็กให้ว่าทันเรือรอบไหน แล้วชำระเงินออนไลน์ได้เลย",
      en: "Book on seatoo.co/book: enter your flight into Hat Yai and the date, we check which boat it makes, and you pay online.",
    },
  },
  {
    q: { th: "ขากลับทำงานอย่างไร?", en: "How does the return trip work?" },
    a: {
      th: `เราส่งข้อความยืนยันเวลารับล่วงหน้า ${RETURN_REMINDER_HOURS} ชั่วโมงทาง WhatsApp แล้วพาคุณจากเกาะกลับถึงสนามบินหาดใหญ่ รถของเรารอรับที่ท่าเรือปากบารา และทีมงานอัปเดตคุณทาง WhatsApp`,
      en: `We confirm your pickup time on WhatsApp ${RETURN_REMINDER_HOURS} hours ahead, then bring you from the island back to Hat Yai airport: our van meets your boat at Pak Bara, and the team updates you on WhatsApp.`,
    },
  },
];

/** W-3: the five questions on the home page (the FAQPage JSON-LD on home uses the same five). */
const OTHER_ISLANDS: FaqItem = {
  q: { th: "ไปเกาะอื่นได้ไหม?", en: "Can I book other islands?" },
  a: {
    th: "วันนี้เปิดจองเส้นทางหาดใหญ่ → เกาะหลีเป๊ะ เกาะอื่นยังไม่เปิดจอง ลงชื่อที่หน้าเกาะนั้นไว้ แล้วเราจะแจ้งคุณเมื่อเปิด",
    en: "Today you can book Hat Yai → Koh Lipe. Other islands aren't open yet — leave your contact on the island's page and we'll tell you when it opens.",
  },
};

const byEn = (en: string) => HOME_FAQS.find((f) => f.q.en === en)!;

export const HOME_FAQ_SHORT: FaqItem[] = [
  HOME_FAQS[0],
  byEn("What if my flight into Hat Yai is delayed?"),
  byEn("What if sailings are cancelled for weather?"),
  byEn("Do you sell flights or hotel rooms?"),
  OTHER_ISLANDS,
];
