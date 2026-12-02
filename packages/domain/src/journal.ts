import { LText } from "./types";

export type JournalCategory = "planning" | "mobility" | "stays" | "diving" | "lifestyle";

export interface JournalArticle {
  slug: string;
  category: JournalCategory;
  title: LText;
  excerpt: LText;
  image: string;
  readMin: number;
  publishedAt: string;
  author: string;
  featured?: boolean;
  sections: { heading: LText; body: LText }[];
  embed: {
    type: "search" | "experience" | "stay" | "destination";
    target: string;
    badge: LText;
    title: LText;
    subtitle: LText;
    cta: LText;
    priceHint?: string;
  };
}

export const JOURNAL_CATEGORIES: { id: "all" | JournalCategory; label: LText }[] = [
  { id: "all", label: { th: "ทั้งหมด", en: "All stories" } },
  { id: "planning", label: { th: "วางแผนเดินทาง", en: "Trip Planning" } },
  { id: "mobility", label: { th: "Hong Move EV & เรือ", en: "Hong Move EV & Boats" } },
  { id: "stays", label: { th: "คู่มือที่พักหน้าหาด", en: "Beachfront Stays" } },
  { id: "diving", label: { th: "ดำน้ำ & ทะเล", en: "Diving & Reefs" } },
  { id: "lifestyle", label: { th: "เที่ยวแบบตัวเบา", en: "Travel Light" } },
];

export const JOURNAL_ARTICLES: JournalArticle[] = [
  {
    slug: "hat-yai-flight-to-pak-bara-speedboat-guide",
    category: "planning",
    featured: true,
    title: {
      th: "ลงเครื่องหาดใหญ่กี่โมงให้ทันสปีดโบ๊ทปากบารา? คู่มือซิงค์เวลา 2026",
      en: "What flight to Hat Yai catches the Pak Bara speedboat? The 2026 timing guide",
    },
    excerpt: {
      th: "สรุปเวลาจริงตั้งแต่รับกระเป๋าสนามบินหาดใหญ่ นั่งรถไฟฟ้า Hong Move EV สู่ปากบารา 1 ชม. 45 นาที จนถึงเหยียบทรายหน้าหาดเกาะหลีเป๊ะโดยไม่ตกเรือ",
      en: "Real door-to-beach timings from Hat Yai Airport baggage claim via Hong Move 100% EV to Pak Bara Pier and straight onto Koh Lipe's sand.",
    },
    image: "/images/hero-lipe.jpg",
    readMin: 5,
    publishedAt: "2026-11-20",
    author: "Seatoo Editorial",
    sections: [
      {
        heading: { th: "สูตรคำนวณเวลาที่ปลอดภัยที่สุด (ไม่วิ่ง ไม่ลุ้น)", en: "The safe buffer formula" },
        body: {
          th: "ระยะทางจากสนามบินหาดใหญ่ (HDY) ไปท่าเรือปากบาราอยู่ที่ประมาณ 125 กิโลเมตร ใช้เวลาขับรถจริง 1 ชั่วโมง 45 นาที หากคุณลงเครื่องก่อน 08:40 น. (เช่น FD3102 หรือ VZ320) จะทันสปีดโบ๊ทรอบ 11:30 น. แบบสบายๆ และถึงหน้าหาดรีสอร์ทบนเกาะหลีเป๊ะเวลา 13:20 น. ทันเช็คอินพอดี",
          en: "Hat Yai Airport (HDY) sits 125 km from Pak Bara Pier — roughly 1 hour 45 minutes by road. Landing before 08:40 (e.g. FD3102 or VZ320) comfortably catches the 11:30 speedboat, putting your feet on Koh Lipe's beach by 13:20 right in time for check-in.",
        },
      },
      {
        heading: { th: "ลดเวลาต่อคิวหน้าท่าเรือจาก 40 นาที เหลือ 3 นาที", en: "Cutting pier wait time from 40 minutes to 3" },
        body: {
          th: "จุดที่ทำให้นักท่องเที่ยวตกเรือบ่อยที่สุดไม่ใช่รถติด แต่คือการต่อคิวแลกตั๋วกระดาษ จ่ายค่าเข้าท่าเรือ และจ่ายค่าอุทยานฯ แยกเคาน์เตอร์ เมื่อจองผ่าน Seatoo ทีมงานหน้าท่าปากบาราจะออกตั๋วและเคลียร์ค่าธรรมเนียมทั้งหมดไว้ล่วงหน้า คุณแค่สแกน 1-QR แล้วเดินขึ้นเรือได้เลย",
          en: "Missed boats rarely come from traffic — they happen in paper-ticket and park-fee queues. With Seatoo's 1-QR Fast-Track, our Pak Bara desk pre-clears your boarding pass and fees so you walk straight onto the pier.",
        },
      },
      {
        heading: { th: "แล้วขากลับควรจองไฟล์ทออกจากหาดใหญ่กี่โมง?", en: "What about your return flight from Hat Yai?" },
        body: {
          th: "แนะนำจองไฟล์ทออกจาก HDY หลัง 15:00 น. สำหรับเรือรอบเช้า 09:30 น. หรือหลัง 17:30 น. สำหรับเรือรอบ 11:30 น. เพื่อให้มีเวลาเผื่อเช็คอินสนามบินอย่างน้อย 90 นาที",
          en: "Book return flights departing HDY after 15:00 if taking the 09:30 morning boat, or after 17:30 for the 11:30 sailing — giving you a calm 90-minute airport buffer.",
        },
      },
    ],
    embed: {
      type: "search",
      target: "/search?from=hdy&to=koh-lipe&flight=FD3102&time=08:05",
      badge: { th: "FLIGHT-SYNCED TRANSFER", en: "FLIGHT-SYNCED TRANSFER" },
      title: { th: "เช็กรอบ Hong Move EV + สปีดโบ๊ทตามเวลาไฟล์ทของคุณ", en: "Match your flight to Hong Move EV + Speedboat" },
      subtitle: {
        th: "รวมรถรับสนามบิน HDY + 1-QR Fast-Track + หางยาวส่งหน้าหาด",
        en: "Includes HDY pickup, 1-QR pier fast-track & beachfront longtail",
      },
      cta: { th: "เช็กรอบเวลาเลย", en: "Check live schedules" },
      priceHint: "฿1,900",
    },
  },
  {
    slug: "hong-move-ev-airport-taxi-hat-yai-to-pak-bara",
    category: "mobility",
    title: {
      th: "รีวิวรถไฟฟ้า Hong Move 100% EV จากสนามบินหาดใหญ่ไปปากบารา เงียบ สะอาด ออกทันที",
      en: "Riding Hong Move 100% EV from Hat Yai Airport to Pak Bara Pier",
    },
    excerpt: {
      th: "ทำไมนักเดินทางรุ่นใหม่ถึงเลือกแท็กซี่ไฟฟ้าสัมปทานสนามบินหาดใหญ่อย่าง Hong Move แทนรถตู้จอยแบบเดิม พร้อมเทียบราคาต่อคนเมื่อไปกัน 3–4 คน",
      en: "Why travelers are switching to Hat Yai Airport's official 100% electric taxi partner for the 105-minute coastal drive to Pak Bara.",
    },
    image: "/images/dest-koh-lanta.jpg",
    readMin: 4,
    publishedAt: "2026-11-18",
    author: "ทีม Mobility Seatoo",
    sections: [
      {
        heading: { th: "ขึ้นรถที่ประตูขาเข้าสนามบินหาดใหญ่ได้ทันที", en: "Official curb pickup at Hat Yai Arrivals" },
        body: {
          th: "เพราะ Hong Move เป็นผู้ได้รับสัมปทานรถไฟฟ้าประจำสนามบินหาดใหญ่อย่างเป็นทางการ รถจึงจอดรอรับได้ใกล้ประตูผู้โดยสารขาเข้า ไม่ต้องลากกระเป๋าเดินข้ามลานจอดรถไกลๆ และออกเดินทางได้ทันทีที่คุณรับกระเป๋าเสร็จโดยไม่ต้องรอผู้โดยสารไฟล์ทอื่น",
          en: "As an official Hat Yai Airport EV concession holder, Hong Move meets you right outside Arrivals — no dragging suitcases across distant parking lots and zero waiting for other flights.",
        },
      },
      {
        heading: { th: "ไป 3–4 คน หารแล้วแทบไม่ต่างจากรถจอย แต่สบายกว่ามาก", en: "Nearly the same price per person for groups of 3–4" },
        body: {
          th: "Hong Move Private EV (BYD Atto 3) ไป-กลับเหมาคัน ฿2,400 หากไปกัน 3 คนตกคนละ ฿800 (ต่างจากรถจอยแค่ ฿100) หรือถ้าไปเป็นกลุ่ม 4–7 คน เลือก Hong Move EV MPV (BYD M6) ใส่กระเป๋าเดินทางใบใหญ่ได้ครบทุกใบ ใช้โค้ด HONGMOVE ลดเพิ่มอีก ฿300",
          en: "A round-trip Hong Move Private EV (BYD Atto 3) is ฿2,400 — just ฿800 per person for three travelers. Larger groups can pick the BYD M6 EV MPV, and code HONGMOVE takes an extra ฿300 off.",
        },
      },
    ],
    embed: {
      type: "search",
      target: "/search?from=hdy&to=koh-lipe&van=hongmove-ev",
      badge: { th: "OFFICIAL EV PARTNER · CODE: HONGMOVE", en: "OFFICIAL EV PARTNER · CODE: HONGMOVE" },
      title: { th: "จอง Hong Move 100% EV + สปีดโบ๊ทปากบารา", en: "Book Hong Move 100% EV + Pak Bara Speedboat" },
      subtitle: {
        th: "รถไฟฟ้า 100% ส่วนตัว ออกทันทีที่รับกระเป๋า ใส่โค้ด HONGMOVE ลด ฿300",
        en: "Private 100% electric ride straight from HDY Arrivals · Use code HONGMOVE",
      },
      cta: { th: "เลือก Hong Move EV", en: "Select Hong Move EV" },
      priceHint: "฿2,400 / คัน",
    },
  },
  {
    slug: "sunrise-vs-pattaya-vs-sunset-beach-koh-lipe",
    category: "stays",
    title: {
      th: "เลือกหาดไหนดีบนเกาะหลีเป๊ะ? เทียบหาดซันไรส์ vs พัทยา vs ซันเซ็ต",
      en: "Sunrise vs. Pattaya vs. Sunset Beach: Where to stay on Koh Lipe",
    },
    excerpt: {
      th: "แต่ละหาดบนเกาะหลีเป๊ะมีอารมณ์ต่างกันชัดเจน ทั้งความใสของน้ำ ทิศทางคลื่นลม และระยะเดินไปถนนคนเดิน นี่คือคู่มือเลือกที่พักให้ตรงสไตล์คุณ",
      en: "Each of Koh Lipe's three beaches has a distinct personality — here is how to pick the right sand for your travel style.",
    },
    image: "/images/stay-idyllic.jpg",
    readMin: 6,
    publishedAt: "2026-11-15",
    author: "พิมพ์ชนก · Seatoo Curators",
    sections: [
      {
        heading: {
          th: "หาดซันไรส์ (Sunrise Beach) — น้ำใสสีเทอร์ควอยซ์ ดำน้ำหน้าหาดได้เลย",
          en: "Sunrise Beach — turquoise water & house-reef snorkeling",
        },
        body: {
          th: "เหมาะกับสายถ่ายรูปและคนรักความสงบ ตื่นเช้ามาดูพระอาทิตย์ขึ้นพร้อมวิวเกาะอาดังตรงหน้า น้ำใสที่สุดบนเกาะและพายคายัคออกไปเกาะกลาสได้ รีสอร์ทแนะนำคือ Idyllic Concept, Irene Resort และ Castaway",
          en: "Best for turquoise mornings, Koh Adang views and swimming straight off the sand to coral heads. Top beachfront picks: Idyllic Concept, Irene Resort and Castaway.",
        },
      },
      {
        heading: {
          th: "หาดพัทยา (Pattaya Beach) — ทรายขาวละเอียด ใกล้ถนนคนเดิน",
          en: "Pattaya Beach — powder sand & steps from Walking Street",
        },
        body: {
          th: "โค้งอ่าวกว้าง ทรายขาวเนียนเหมือนแป้ง เดินไปร้านอาหารและคาเฟ่บนถนนคนเดินได้ใน 2 นาที เหมาะกับกลุ่มเพื่อนและครอบครัว รีสอร์ทแนะนำคือ Akira Lipe, Mali Resort และ Bulow Casa",
          en: "Wide crescent bay with flour-soft sand just two minutes from Walking Street dining. Ideal for groups and families: Akira Lipe, Mali Resort and Bulow Casa.",
        },
      },
    ],
    embed: {
      type: "stay",
      target: "/stays/idyllic-concept",
      badge: { th: "DIRECT BEACHFRONT DROP-OFF", en: "DIRECT BEACHFRONT DROP-OFF" },
      title: { th: "Idyllic Concept Resort · หาดซันไรส์", en: "Idyllic Concept Resort · Sunrise Beach" },
      subtitle: { th: "เรือหางยาวเทียบส่งหน้าบีชบาร์ เดิน 20 เมตรถึงล็อบบี้", en: "Longtail drops you right at the beach bar, 20m from lobby" },
      cta: { th: "ดูห้องพัก & จองพร้อมเรือ", en: "View stay" },
      priceHint: "฿4,500 / คืน",
    },
  },
  {
    slug: "inner-vs-outer-reef-snorkeling-koh-lipe",
    category: "diving",
    title: {
      th: "ดำน้ำหลีเป๊ะ โซนใน vs โซนนอก เลือกแบบไหนคุ้มกว่า? พร้อมเทคนิคหลบคน",
      en: "Inner vs. Outer Reef on Koh Lipe: How local captains beat the crowds",
    },
    excerpt: {
      th: "ร่องน้ำจาบังปะการังอ่อน 7 สีอยู่โซนใน ส่วนเกาะหินซ้อนและลากูนเกาะรอกลอยอยู่โซนนอก มาดูตารางจังหวะน้ำที่กัปตันเจ้าถิ่นใช้จริง",
      en: "Seven-color soft coral at Jabang Channel vs. the untouched gardens of Koh Hin Son and Koh Rokloy.",
    },
    image: "/images/exp-longtail.jpg",
    readMin: 5,
    publishedAt: "2026-11-12",
    author: "บังหมัด สาและ",
    sections: [
      {
        heading: { th: "โซนใน (Inner Reef) — ไฮไลต์ครบ เหมาะกับครั้งแรก", en: "Inner Reef — iconic highlights for first-timers" },
        body: {
          th: "จุดเด่นคือร่องน้ำจาบังที่มีปะการังอ่อนสีชมพู-ม่วง-ส้มหนาแน่นมาก เคล็ดลับคือต้องออกเรือส่วนตัวรอบ 08:30 น. เพื่อไปถึงก่อนกรุ๊ปจอยทัวร์ที่จะมาถึงตอน 10:00 น. น้ำจะนิ่งและมองเห็นชัดกว่ามาก",
          en: "Jabang Channel's neon soft corals are legendary. The secret is departing privately at 08:30 so you arrive before big tour boats roll in at 10:00 — calmer current and crystal visibility.",
        },
      },
      {
        heading: { th: "โซนนอก (Outer Reef) — สวรรค์ของคนอยากหนีคนเยอะ", en: "Outer Reef — pristine corals & zero crowds" },
        body: {
          th: "ถ้าพัก 3 คืนขึ้นไป แนะนำจัดโซนนอกเพิ่มอีก 1 วัน จะได้เห็นเกาะหินซ้อน อ่าวกำนัน และเกาะรอกลอยที่น้ำตื้นใสเป็นสีมรกต",
          en: "Staying 3+ nights? Dedicate a second day to the Outer Reef — Koh Hin Son, Ao Kamnan and the emerald shallows of Koh Rokloy.",
        },
      },
    ],
    embed: {
      type: "experience",
      target: "/experiences/private-longtail-4-islands",
      badge: { th: "PRIVATE LONGTAIL · SPLITTABLE", en: "PRIVATE LONGTAIL · SPLITTABLE" },
      title: { th: "เหมาเรือหางยาวส่วนตัว 4 เกาะกับบังหมัด", en: "Private 4-Island Longtail with Captain Mad" },
      subtitle: {
        th: "ออกเช้า 08:30 หลบคน รับ-ส่งตรงหน้าหาดที่พัก หารได้สูงสุด 6 คน",
        en: "08:30 early start, resort beach pickup, split up to 6 guests",
      },
      cta: { th: "ดูรายละเอียดทริป", en: "View trip" },
      priceHint: "฿2,200 / ลำ",
    },
  },
  {
    slug: "split-sunset-catamaran-with-friends",
    category: "lifestyle",
    title: {
      th: "ไปกันแค่ 2 คน แต่อยากล่องเรือยอร์ช? ใช้ Split Link หารค่าเรือเหลือคนละสองพันกว่า",
      en: "Sailing a 42ft catamaran on a budget: How Split Boat Links work",
    },
    excerpt: {
      th: "ไม่ต้องสำรองจ่ายแทนเพื่อนทั้งลำ แค่กดเปิดโหมดหารค่าเรือแล้วส่งลิงก์ลงกลุ่ม LINE เพื่อนกดจ่ายส่วนของตัวเองผ่าน PromptPay ได้ทันที",
      en: "No more chasing friends for bank transfers. Pay only your share today and let everyone else settle their own spot.",
    },
    image: "/images/exp-yacht.jpg",
    readMin: 3,
    publishedAt: "2026-11-10",
    author: "Seatoo Editorial",
    sections: [
      {
        heading: { th: "จ่ายเฉพาะส่วนของคุณ ระบบเก็บส่วนที่เหลือให้เอง", en: "Pay your share, let the link do the rest" },
        body: {
          th: "เรือคาตามารัน Andaman Breeze 42 ฟุต ราคาเหมาลำ ฿14,500 หากชวนเพื่อนหาร 6 คน ตกเพียงคนละ ฿2,417 พร้อม Paddle Board และเรือ Tender รับจากหน้าหาดรีสอร์ท",
          en: "The 42ft Andaman Breeze catamaran is ฿14,500 full charter — split 6 ways, that's just ฿2,417 per person with paddle boards and beach tender pickup included.",
        },
      },
    ],
    embed: {
      type: "experience",
      target: "/experiences/sunset-catamaran",
      badge: { th: "SPLIT PAYMENT READY", en: "SPLIT PAYMENT READY" },
      title: { th: "ล่องเรือคาตามารันชมพระอาทิตย์ตก", en: "Sunset Catamaran Sail" },
      subtitle: { th: "เปิดโหมดหารค่าเรือได้สูงสุด 10 คน เริ่มต้น ~฿1,450/คน", en: "Split up to 10 ways — from ~฿1,450 per person" },
      cta: { th: "สร้างลิงก์หารค่าเรือ", en: "Book or split boat" },
      priceHint: "฿14,500 / ลำ",
    },
  },
  {
    slug: "pack-carry-on-only-for-island-trips",
    category: "lifestyle",
    title: {
      th: "เที่ยวเกาะ 4 วันด้วยกระเป๋า Carry-on ใบเดียว: เช่าอุปกรณ์ซีลฆ่าเชื้อ & ลองชุดที่รีสอร์ท",
      en: "Carry-on only to Koh Lipe: Zero-stock gear rental & resort try-ons",
    },
    excerpt: {
      th: "ประหยัดค่าน้ำหนักกระเป๋าโหลดและไม่ต้องแบกฟินเปียกกลับบ้าน ด้วยบริการส่งอุปกรณ์ดำน้ำซีลฆ่าเชื้อและชุดรีสอร์ทแวร์ตรงถึงหน้าหาด",
      en: "Skip airline baggage fees and wet fins in your suitcase with sanitised gear and resortwear delivered directly to your hotel.",
    },
    image: "/images/gear-snorkel.jpg",
    readMin: 4,
    publishedAt: "2026-11-08",
    author: "Seatoo Editorial",
    sections: [
      {
        heading: { th: "ทุกชิ้นทำความสะอาดด้วยน้ำยาฆ่าเชื้อและซีลถุงก่อนขึ้นเรือ", en: "Sanitised, sealed and waiting on your longtail" },
        body: {
          th: "ชุดดำน้ำ ตีนกบยาว Freedive กล้อง Action Cam และเสื้อกันแดด UV50+ ถูกจัดเตรียมจากร้านพาร์ทเนอร์บนเกาะและส่งไปพร้อมเรือหางยาววันแรก วันเช็คเอาท์แค่วางคืนที่ฟรอนต์รีสอร์ท",
          en: "Snorkel sets, long fins, action cams and UV50+ rash guards are prepared by local dive shops and loaded onto your arrival longtail. Leave them at reception on check-out.",
        },
      },
    ],
    embed: {
      type: "destination",
      target: "/destinations/koh-lipe",
      badge: { th: "ZERO-STOCK RENTAL", en: "ZERO-STOCK RENTAL" },
      title: { th: "เลือกเช่าอุปกรณ์ดำน้ำ & กล้อง Action Cam", en: "Browse sanitised dive gear & action cams" },
      subtitle: { th: "เริ่มต้น ฿60–฿300/วัน ส่งถึงหน้าหาดรีสอร์ท", en: "From ฿60–฿300/day, delivered right to your beach" },
      cta: { th: "ดูรายการอุปกรณ์เช่า", en: "Explore rentals" },
      priceHint: "฿150 / วัน",
    },
  },
  {
    slug: "andaman-season-calendar-when-to-visit-lipe",
    category: "planning",
    title: {
      th: "ปฏิทินฤดูกาลเกาะหลีเป๊ะ: เดือนไหนทะเลเรียบเหมือนกระจก เดือนไหนราคาดีที่สุด?",
      en: "Koh Lipe season calendar: Calmest glass-water months & best value",
    },
    excerpt: {
      th: "เช็กทิศทางลมมรสุมทั้ง 12 เดือน พร้อมระบบรายงานคลื่นลมสด 07:30 น. จากกัปตันหน้างานทุกเช้า",
      en: "Month-by-month monsoon patterns plus how Seatoo's 07:30 daily captain sea report keeps every sailing safe.",
    },
    image: "/images/dest-koh-lipe.jpg",
    readMin: 4,
    publishedAt: "2026-11-05",
    author: "Seatoo Operations",
    sections: [
      {
        heading: { th: "พ.ย. – เม.ย.: ไฮซีซั่น น้ำใส ฝั่งพัทยาและซันไรส์เรียบสนิท", en: "Nov – Apr: Peak clarity & glassy seas" },
        body: {
          th: "ช่วงปลายพฤศจิกายนถึงเมษายนคือช่วงที่สวยที่สุดของอันดามันใต้ ทัศนวิสัยใต้น้ำสูง 15–25 เมตร เรือสปีดโบ๊ทและเรือหางยาวเข้าจอดหน้าหาดได้ครบทั้ง 3 หาด",
          en: "Late November through April brings 15–25m underwater visibility and mirror-flat seas across all three beaches.",
        },
      },
    ],
    embed: {
      type: "destination",
      target: "/destinations/koh-lipe",
      badge: { th: "LIVE SEA ADVISORY", en: "LIVE SEA ADVISORY" },
      title: { th: "ดูสภาพทะเลเกาะหลีเป๊ะวันนี้ & คู่มือเกาะ", en: "Check today's Koh Lipe sea report" },
      subtitle: { th: "อัปเดตตรงจากกัปตันหน้างานทุกเช้าเวลา 07:30 น.", en: "Updated daily at 07:30 by local captains" },
      cta: { th: "ดูสภาพทะเลวันนี้", en: "View live report" },
    },
  },
  {
    slug: "first-time-freediving-koh-adang-guide",
    category: "diving",
    title: {
      th: "1 วันกับคลาส Freedive มือใหม่ที่เกาะอาดัง: กลั้นหายใจไม่ได้ก็ลงใต้น้ำสวยๆ ได้",
      en: "First-time freediving off Koh Adang: Even if you've never dived before",
    },
    excerpt: {
      th: "เบื้องหลังคลาสครึ่งวันกับครูนีน่า เรียนเทคนิคหายใจ ปรับหู และถ่ายคลิป 4K ใต้น้ำแบบไม่กดดัน",
      en: "Inside Kru Nina's relaxed half-day freediving session — breathwork, equalisation and 4K underwater clips.",
    },
    image: "/images/exp-freedive.jpg",
    readMin: 4,
    publishedAt: "2026-11-02",
    author: "นีน่า วงศ์สมุทร (SSI)",
    sections: [
      {
        heading: { th: "เริ่มจากความผ่อนคลาย ไม่ใช่ความลึก", en: "Relaxation first, depth second" },
        body: {
          th: "นักเรียนกว่า 80% มาแบบไม่เคยดำน้ำตัวเปล่ามาก่อน แค่เรียนรู้วิธีหายใจและปรับหูอย่างถูกวิธี ภายใน 2 ชั่วโมงทุกคนสามารถลงไปชมปะการังที่ระดับ 5–8 เมตรได้อย่างปลอดภัยและได้คลิปสวยๆ กลับบ้าน",
          en: "Over 80% of our students have never freedived before. With proper breathwork and gentle equalisation coaching, almost everyone glides comfortably to 5–8 meters within two hours.",
        },
      },
    ],
    embed: {
      type: "experience",
      target: "/experiences/beginner-freedive",
      badge: { th: "SSI CERTIFIED · MAX 4 GUESTS", en: "SSI CERTIFIED · MAX 4 GUESTS" },
      title: { th: "Freedive สำหรับมือใหม่ ครึ่งวัน (ครูนีน่า)", en: "Beginner Freediving Half-Day" },
      subtitle: { th: "รวมชุดฟรีไดฟ์ครบชุด + เรือ + คลิป 4K ใต้น้ำ", en: "Full freediving kit, boat & 4K underwater clips included" },
      cta: { th: "จองรอบเรียน", en: "Book session" },
      priceHint: "฿3,800 / ท่าน",
    },
  },
];

export function findArticle(slug: string) {
  return JOURNAL_ARTICLES.find((a) => a.slug === slug);
}
