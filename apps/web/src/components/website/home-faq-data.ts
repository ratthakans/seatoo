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
      th: `ราคาต่อคน ไป–กลับ: รถตู้จากสนามบินหาดใหญ่ถึงท่าเรือปากบารา สปีดโบ๊ทไปเกาะหลีเป๊ะ เรือหางยาวส่งหน้าหาด ค่าท่าเรือ และกระเป๋า มีเจ้าหน้าที่ SEATOO ต้อนรับที่ท่าเรือปากบารา และทีมงานแจ้งข่าวทาง WhatsApp ไม่รวมค่าอุทยานแห่งชาติตะรุเตา ซึ่งจ่ายเองที่เกาะ (ต่างชาติ ฿${parkIntl} · คนไทย ฿${parkThai})`,
      en: `Per person, round trip: the van from Hat Yai airport to Pak Bara pier, the speedboat to Koh Lipe, the beach longtail, pier fee and luggage. A SEATOO Host welcomes you at Pak Bara pier, and the team updates you on WhatsApp. Not included: the Tarutao National Park fee, paid on site (foreign visitors ฿${parkIntl} · Thai ฿${parkThai}).`,
    },
  },
  {
    q: { th: "ค่าอุทยานรวมในราคาหรือยัง?", en: "Is the national park fee included?" },
    a: {
      th: `ไม่รวม ค่าอุทยานแห่งชาติตะรุเตาจ่ายเองที่เกาะ (ต่างชาติ ฿${parkIntl} · คนไทย ฿${parkThai} ต่อคน)`,
      en: `No. You pay the Tarutao National Park fee on site (foreign visitors ฿${parkIntl} · Thai ฿${parkThai} per person).`,
    },
  },
  {
    q: { th: "ถ้าเที่ยวบินลงหาดใหญ่ดีเลย์ จะตกเรือไหม?", en: "What if my flight into Hat Yai is delayed?" },
    a: {
      th: `ถ้าเที่ยวบินเข้าเงื่อนไข (ลงตามตารางไม่เกินเวลาตัดรับที่แสดงตอนจอง) แล้วดีเลย์จนตกเรือ เราย้ายคุณไปรถ–เรือรอบถัดไปฟรี หรือจองเรือเช้าวันถัดไปให้ และจัดหาหรือคืนค่าที่พัก 1 คืนใกล้ท่าเรือปากบารา (ไม่เกิน ฿${cap} ต่อห้อง เก็บใบเสร็จไว้) ดูเงื่อนไขที่หน้า${label("guarantee.name", "th")}`,
      en: `If your flight is eligible (scheduled to land by the cutoff shown at booking) and a delay makes you miss the boat, we move you to the next van and boat for free, or book the next-morning boat and arrange or reimburse one night near Pak Bara pier (up to ฿${cap} per room, keep the receipt). See the ${label("guarantee.name", "en")} page.`,
    },
  },
  {
    q: { th: "ถ้าประกาศงดเดินเรือเพราะคลื่นลม?", en: "What if sailings are cancelled for weather?" },
    a: {
      th: "ถ้ากรมเจ้าท่าประกาศงดเดินเรือ เราเลื่อนรอบรถ–เรือให้ฟรี และช่วยหาที่พักใกล้ท่าเรือ แต่คุณจ่ายค่าที่พักเอง ถ้าไม่อยากเลื่อนรอบ เราคืนเงินเต็มจำนวน",
      en: "If the Marine Department suspends sailings, we rebook your van and boat for free and help you find a room near the pier. You pay for the room. If you'd rather not rebook, we refund you in full.",
    },
  },
  {
    q: { th: "SEATOO ขายตั๋วเครื่องบินหรือห้องพักไหม?", en: "Do you sell flights or hotel rooms?" },
    a: {
      th: "ไม่ขาย คุณจองเที่ยวบินกับสายการบิน และจองห้องกับที่พักเอง SEATOO ดูแลช่วงสนามบินหาดใหญ่ถึงหน้าหาดบนเกาะหลีเป๊ะ",
      en: "No. You book your flight with the airline and your room with the hotel. SEATOO looks after Hat Yai airport to your beach on Koh Lipe.",
    },
  },
  {
    q: { th: "จองได้ที่ไหน?", en: "Where do I book?" },
    a: {
      th: "ที่หน้าจอง /book กรอกเที่ยวบินที่ลงหาดใหญ่และวันที่ เราเช็กว่าทันเรือรอบไหน แล้วจ่ายออนไลน์",
      en: "On the /book page: enter your flight into Hat Yai and the date, we check which boat it makes, and you pay online.",
    },
  },
  {
    q: { th: "ขากลับทำงานยังไง?", en: "How does the return trip work?" },
    a: {
      th: `เรายืนยันเวลารับทาง WhatsApp ล่วงหน้า ${RETURN_REMINDER_HOURS} ชั่วโมง เรือพาคุณกลับปากบารา แล้วรถตู้ส่งถึงสนามบินหาดใหญ่`,
      en: `We confirm your pickup time on WhatsApp ${RETURN_REMINDER_HOURS} hours ahead. The boat takes you back to Pak Bara, then the van to Hat Yai airport.`,
    },
  },
];

/** W-3: the five questions on the home page (the FAQPage JSON-LD on home uses the same five). */
const OTHER_ISLANDS: FaqItem = {
  q: { th: "ไปเกาะอื่นได้ไหม?", en: "Can I book other islands?" },
  a: {
    th: "วันนี้จองได้เส้นทางหาดใหญ่ → เกาะหลีเป๊ะ เกาะอื่นยังไม่เปิด ลงชื่อไว้ที่หน้าเกาะ แล้วเราแจ้งคุณเมื่อเปิด",
    en: "Today you can book Hat Yai → Koh Lipe. Other islands aren't open yet: leave your contact on the island's page and we'll tell you when it opens.",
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

/** W-5: the FAQ on /how-it-works — the questions its five steps don't answer. */
export const HOW_IT_WORKS_FAQ: FaqItem[] = [
  byEn("What if my flight into Hat Yai is delayed?"),
  byEn("What if sailings are cancelled for weather?"),
  byEn("Do you sell flights or hotel rooms?"),
];
