import { LText } from "./types";
import { CONCIERGE, CUTOFF_CONFIG, connectionCutoff } from "./concierge";

/**
 * SEATOO Journal (V-3, v8 "ไปทะเล ไม่ต้องคิดเอง"): general, factual guides to Koh Lipe and the
 * islands around it. No named shops, resorts, operators or people, and no prices except our own
 * product's, which are read from `CONCIERGE` so they can never drift from what we sell.
 */
export type JournalCategory = "islands" | "diving" | "water" | "food" | "getting-there" | "planning";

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
}

export const JOURNAL_CATEGORIES: { id: "all" | JournalCategory; label: LText }[] = [
  { id: "all", label: { th: "ทั้งหมด", en: "All stories" } },
  { id: "islands", label: { th: "เกาะ & หาด", en: "Islands & Beaches" } },
  { id: "diving", label: { th: "ดำน้ำ", en: "Diving & Snorkelling" } },
  { id: "water", label: { th: "กิจกรรมทางน้ำ", en: "Kayak, SUP & Longtail" } },
  { id: "food", label: { th: "อาหาร", en: "Food" } },
  { id: "getting-there", label: { th: "การเดินทาง", en: "Getting There" } },
  { id: "planning", label: { th: "วางแผนทริป", en: "Trip Planning" } },
];

const AUTHOR = "SEATOO Editorial";
const PRICE_TH = `${CONCIERGE.pricePerPerson.toLocaleString("en-US")} บาท`;
const PRICE_EN = `฿${CONCIERGE.pricePerPerson.toLocaleString("en-US")}`;
const VAN_HOURS = CUTOFF_CONFIG.vanMin / 60;
const LAST_BOAT = CUTOFF_CONFIG.lastGuaranteedBoat;
const LAST_LANDING = connectionCutoff(LAST_BOAT);

export const JOURNAL_ARTICLES: JournalArticle[] = [
  // ---------------------------------------------------------------- Getting there
  {
    slug: "hat-yai-flight-to-pak-bara-speedboat-guide",
    category: "getting-there",
    featured: true,
    title: {
      th: "บินลงหาดใหญ่ ไปเกาะหลีเป๊ะยังไง: รถ เรือ และเวลาที่ต้องเผื่อ",
      en: "Hat Yai to Koh Lipe: how the flight, van and speedboat fit together",
    },
    excerpt: {
      th: "เส้นทางจากสนามบินหาดใหญ่ถึงหาดบนเกาะหลีเป๊ะมี 3 ช่วง รู้ว่าแต่ละช่วงใช้เวลาเท่าไร แล้วจะเลือกไฟลท์ได้ไม่ต้องลุ้น",
      en: "The trip from Hat Yai airport to the sand on Koh Lipe has three legs. Know how long each takes and choosing a flight stops being a gamble.",
    },
    image: "/images/stay-akira.jpg",
    readMin: 5,
    publishedAt: "2026-12-04",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "3 ช่วงของการเดินทาง", en: "Three legs, one day" },
        body: {
          th: `ช่วงแรกคือรถจากสนามบินหาดใหญ่ (HDY) ไปท่าเรือปากบารา จังหวัดสตูล ใช้เวลาราว ${VAN_HOURS} ชั่วโมง ช่วงที่สองคือสปีดโบ๊ทจากปากบาราไปเกาะหลีเป๊ะ ใช้เวลาประมาณ 1 ชั่วโมงครึ่งถึง 2 ชั่วโมง ขึ้นกับคลื่นและจุดแวะ ช่วงสุดท้ายคือการเข้าฝั่ง เรือใหญ่มักจอดนอกหาด แล้วต่อเรือหางยาวหรือแพลอยเข้าฝั่ง`,
          en: `First, a van from Hat Yai airport (HDY) to Pak Bara pier in Satun province — about ${VAN_HOURS} hours. Second, a speedboat from Pak Bara to Koh Lipe — roughly 1.5 to 2 hours depending on the sea and stops. Last, getting ashore: larger boats usually stop off the beach and you transfer by longtail or floating pontoon.`,
        },
      },
      {
        heading: { th: "ลงเครื่องกี่โมงถึงทันเรือ", en: "What time do you need to land?" },
        body: {
          th: `นับถอยหลังจากเวลาเรือออก: เคาน์เตอร์ท่าเรือปิดก่อนเรือออกราว ${CUTOFF_CONFIG.checkinCloseBeforeBoatMin} นาที รถ ${VAN_HOURS} ชั่วโมง รอรับกระเป๋าราว ${CUTOFF_CONFIG.baggageMin} นาที และควรเผื่อเครื่องดีเลย์อีก ${CUTOFF_CONFIG.delayBufferMin} นาที ถ้าจะให้ทันเรือรอบ ${LAST_BOAT} น. เครื่องควรลงจอดไม่เกิน ${LAST_LANDING} น. ใส่เลขไฟลท์ในหน้าเช็กไฟลท์ของเรา ระบบจะบอกว่าทันเรือรอบไหน`,
          en: `Count back from the boat: the pier counter closes about ${CUTOFF_CONFIG.checkinCloseBeforeBoatMin} minutes before departure, the drive is ${VAN_HOURS} hours, baggage claim takes around ${CUTOFF_CONFIG.baggageMin} minutes, and it is wise to allow ${CUTOFF_CONFIG.delayBufferMin} minutes for a late flight. To make the ${LAST_BOAT} boat, land by ${LAST_LANDING}. Enter your flight number in our flight check and it shows which boat you make.`,
        },
      },
      {
        heading: { th: "ขากลับ", en: "The way back" },
        body: {
          th: "เรือจากหลีเป๊ะกลับปากบาราออกช่วงเช้าถึงบ่าย บวกเวลาเรือและรถแล้ว ไฟลท์ขากลับจากหาดใหญ่ควรเป็นช่วงบ่ายแก่ถึงค่ำ ช่วงที่ทะเลมีคลื่นยิ่งควรเผื่อเวลามากขึ้น หน้าเช็กไฟลท์จะแสดงว่าไฟลท์ขากลับไหนเหมาะกับเรือรอบไหน",
          en: "Boats from Koh Lipe back to Pak Bara leave between morning and early afternoon. Add the boat and the drive, and your flight out of Hat Yai should be late afternoon or evening — leave more room when the sea is rough. The flight check shows which return flights fit each boat.",
        },
      },
      {
        heading: { th: "จบในการจองเดียวกับ SEATOO", en: "One booking with SEATOO" },
        body: {
          th: `SEATOO รวมรถ สปีดโบ๊ท เรือหางยาวเข้าฝั่ง ค่าท่าเรือ และกระเป๋า ไป–กลับ ${PRICE_TH} ต่อคน มีเจ้าหน้าที่ SEATOO ต้อนรับที่ท่าเรือปากบารา พร้อมการันตีถึงเกาะ (เที่ยวบินที่ร่วมโปรแกรม) ค่าธรรมเนียมอุทยานจ่ายเองที่หน้างาน (คนไทย ${CONCIERGE.parkFeeThaiOnSite} บาท ชาวต่างชาติ ${CONCIERGE.parkFeeIntlOnSite} บาท)`,
          en: `SEATOO bundles the van, speedboat, beach longtail, pier fee and luggage, round trip, for ${PRICE_EN} per person, with a SEATOO Host welcoming you at Pak Bara pier and the Seamless Arrival Guarantee. The national park fee is paid on site (Thai ${CONCIERGE.parkFeeThaiOnSite} baht, international ${CONCIERGE.parkFeeIntlOnSite} baht).`,
        },
      },
    ],
  },

  // ---------------------------------------------------------------- Islands & beaches
  {
    slug: "sunrise-vs-pattaya-vs-sunset-beach-koh-lipe",
    category: "islands",
    title: {
      th: "หาดพัทยา vs ซันไรส์ vs ซันเซ็ต: หลีเป๊ะหาดไหนเหมาะกับคุณ",
      en: "Pattaya vs Sunrise vs Sunset Beach: which Koh Lipe beach suits you?",
    },
    excerpt: {
      th: "หลีเป๊ะเป็นเกาะเล็กที่เดินถึงกันได้ แต่ละหาดมีบรรยากาศต่างกันชัดเจน รู้ไว้ก่อนเลือกที่พัก",
      en: "Koh Lipe is small enough to walk across, yet each beach has its own character. Worth knowing before you pick where to stay.",
    },
    image: "/images/dest-koh-lipe.jpg",
    readMin: 4,
    publishedAt: "2026-12-03",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "หาดพัทยา: คึกคัก สะดวก", en: "Pattaya Beach: lively and convenient" },
        body: {
          th: "หาดทางใต้ของเกาะ เป็นอ่าวโค้งยาว ทรายขาว และเป็นจุดที่เรือส่วนใหญ่มาส่งนักท่องเที่ยวในช่วงไฮซีซั่น หน้าหาดมีเรือหางยาวจอดเยอะ ร้านอาหารและบาร์เรียงตามแนวหาด เดินไปถนนคนเดินได้ใกล้ เหมาะกับคนมาครั้งแรกที่อยากได้ความสะดวก",
          en: "A long curving bay of white sand on the south side, and where most boats drop visitors in high season. Lots of longtails moored out front, restaurants and bars along the sand, and Walking Street close by. A good pick for first-timers who want everything near.",
        },
      },
      {
        heading: { th: "หาดซันไรส์: กว้าง วิวเกาะ", en: "Sunrise Beach: wide with island views" },
        body: {
          th: "หาดยาวฝั่งตะวันออก มองเห็นเกาะอาดังและเกาะราวีอยู่ตรงหน้า เหมาะกับคนชอบตื่นเช้าดูพระอาทิตย์ขึ้นและเดินเล่นริมหาด บางช่วงน้ำลงจะตื้นมาก ถ้าอยากลงเล่นน้ำทั้งวันควรดูตารางน้ำขึ้นน้ำลงด้วย",
          en: "A long beach on the east coast looking straight at Koh Adang and Koh Rawi. Great for early risers and long walks. Some stretches get very shallow at low tide, so check the tides if you plan to swim all day.",
        },
      },
      {
        heading: { th: "หาดซันเซ็ต: เงียบ ช้า", en: "Sunset Beach: quiet and slow" },
        body: {
          th: "หาดเล็กทางฝั่งตะวันตก คนน้อยกว่าสองหาดแรก เป็นจุดดูพระอาทิตย์ตกของเกาะ เหมาะกับคู่รักหรือคนที่อยากพักผ่อนจริงจัง เดินจากใจกลางเกาะได้ แต่ร้านค้าน้อยกว่า",
          en: "A small beach on the west side, quieter than the other two and the island's sunset spot. Suits couples or anyone who really wants to switch off. It is walkable from the centre, with fewer shops nearby.",
        },
      },
      {
        heading: { th: "ถนนคนเดินเชื่อมทุกอย่าง", en: "Walking Street ties it together" },
        body: {
          th: "ถนนคนเดินเชื่อมหาดพัทยากับหาดซันไรส์ มีร้านอาหาร ร้านกาแฟ และร้านของใช้ ไม่ว่าพักหาดไหนก็เดินมาถึงได้ จึงไม่ต้องกังวลเรื่องหาอะไรกิน เลือกหาดตามบรรยากาศที่ชอบได้เลย",
          en: "Walking Street links Pattaya Beach with Sunrise Beach and is lined with places to eat, cafés and small shops. Whichever beach you stay on you can walk there, so choose by mood rather than by food.",
        },
      },
    ],
  },
  {
    slug: "islands-around-koh-lipe-adang-rawi-hin-ngam",
    category: "islands",
    title: {
      th: "เกาะรอบหลีเป๊ะ: อาดัง ราวี หินงาม ไปอะไรดี",
      en: "The islands around Koh Lipe: Adang, Rawi and Hin Ngam",
    },
    excerpt: {
      th: "หลีเป๊ะอยู่ในอุทยานแห่งชาติตะรุเตา รอบเกาะมีเกาะสวยๆ ที่นั่งเรือหางยาวไปได้ในวันเดียว นี่คือเกาะที่คนนิยมไปมากที่สุด",
      en: "Koh Lipe sits in Tarutao National Park, ringed by islands you can reach by longtail in a day. These are the ones most people visit.",
    },
    image: "/images/exp-longtail.jpg",
    readMin: 4,
    publishedAt: "2026-12-02",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "เกาะอาดัง: เกาะใหญ่ตรงข้ามหลีเป๊ะ", en: "Koh Adang: the big island across the water" },
        body: {
          th: "เกาะอาดังเป็นเกาะภูเขาป่าทึบ อยู่ตรงข้ามหาดซันไรส์ มีที่ทำการอุทยานและลานกางเต็นท์ จุดที่คนนิยมคือการเดินขึ้นจุดชมวิวผาชะโดเพื่อมองลงมาเห็นหลีเป๊ะทั้งเกาะ ทางเดินชันพอสมควร ควรใส่รองเท้าที่เดินป่าได้และพกน้ำไปด้วย",
          en: "Adang is a forested, mountainous island facing Sunrise Beach, with a park station and camping ground. The favourite activity is the climb to Pha Chado viewpoint for a view back over all of Lipe. The trail is steep — wear proper shoes and carry water.",
        },
      },
      {
        heading: { th: "เกาะราวี: หาดยาวและจุดดำน้ำตื้น", en: "Koh Rawi: long beaches and snorkelling" },
        body: {
          th: "เกาะราวีอยู่ทางตะวันตกของอาดัง มีหาดทรายเงียบๆ และแนวปะการังน้ำตื้นรอบเกาะ มักเป็นจุดแวะในทริปเรือหางยาวดำน้ำตื้นแบบครึ่งวันหรือเต็มวัน",
          en: "Rawi lies west of Adang, with quiet beaches and shallow reefs around it. It is a regular stop on half- and full-day longtail snorkelling trips.",
        },
      },
      {
        heading: { th: "เกาะหินงาม: หาดหินกลมสีดำ", en: "Koh Hin Ngam: the beach of smooth black stones" },
        body: {
          th: "แทนที่จะเป็นทราย ชายหาดของเกาะหินงามเต็มไปด้วยหินกลมเรียบสีเข้มที่คลื่นขัดจนเป็นเงา ห้ามเก็บหินกลับบ้าน เพราะเป็นของในเขตอุทยาน และคนท้องถิ่นเชื่อกันว่าจะนำโชคร้ายมาให้",
          en: "Instead of sand, Hin Ngam's beach is covered in dark, round stones polished smooth by the waves. Do not take any home: they are protected inside the national park, and local belief says they bring bad luck.",
        },
      },
      {
        heading: { th: "ก่อนออกเรือ", en: "Before you set off" },
        body: {
          th: "เกาะเหล่านี้อยู่ในเขตอุทยาน ห้ามเก็บปะการัง เปลือกหอย และหิน พกขยะกลับทุกชิ้น ทาครีมกันแดดที่ไม่ทำร้ายปะการัง และพกน้ำดื่มให้พอ ช่วงมรสุมบางพื้นที่ของอุทยานอาจปิดให้เข้าชม ควรเช็กก่อนวางแผน",
          en: "These islands are inside the national park: no collecting coral, shells or stones, and carry all rubbish back. Use reef-safe sunscreen and take enough water. Some park areas may close to visitors during the monsoon, so check before planning.",
        },
      },
    ],
  },

  // ---------------------------------------------------------------- Diving
  {
    slug: "inner-vs-outer-reef-snorkeling-koh-lipe",
    category: "diving",
    title: {
      th: "ดำน้ำตื้นหรือดำลึกที่หลีเป๊ะ: เริ่มยังไง และดูแลปะการังอย่างไร",
      en: "Snorkelling or scuba on Koh Lipe: where to start and how to treat the reef",
    },
    excerpt: {
      th: "จากหน้าหาดถึงแนวปะการังรอบเกาะ เลือกแบบที่เหมาะกับคุณ พร้อมมารยาทใต้น้ำที่ทุกคนควรรู้",
      en: "From the beach to the reefs around the islands — pick what suits you, plus the underwater manners everyone should know.",
    },
    image: "/images/exp-snorkel.jpg",
    readMin: 5,
    publishedAt: "2026-12-01",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "ดำน้ำตื้นจากหน้าหาด", en: "Snorkelling from the beach" },
        body: {
          th: "บางจุดรอบหลีเป๊ะว่ายออกจากหาดไปดูปะการังได้ แต่ต้องระวังเรือหางยาวที่วิ่งเข้าออกตลอด ควรว่ายใกล้ฝั่ง ไปกันอย่างน้อย 2 คน และใช้ห่วงยางหรือทุ่นสีสดให้เรือมองเห็น ถามคนในพื้นที่ก่อนว่าจุดไหนปลอดภัย",
          en: "At some spots around Lipe you can swim out from the beach to the coral, but longtails come and go all day. Stay close to shore, go with at least one other person, and tow a bright float so boats can see you. Ask locally which areas are safe.",
        },
      },
      {
        heading: { th: "ออกเรือไปแนวปะการังรอบเกาะ", en: "Boat trips to the outer reefs" },
        body: {
          th: "ทริปเรือหางยาวหรือเรือดำน้ำตื้นพาไปหลายจุดรอบเกาะอาดัง ราวี และหินงามในวันเดียว น้ำมักใสกว่าและเจอปลามากกว่าหน้าหาด บางจุดมีกระแสน้ำ ใส่เสื้อชูชีพหากว่ายน้ำไม่แข็ง",
          en: "Longtail or snorkel-boat trips cover several spots around Adang, Rawi and Hin Ngam in a day. The water is often clearer with more fish than off the beach. Some sites have current — wear a life jacket if you are not a strong swimmer.",
        },
      },
      {
        heading: { th: "อยากดำลึก (สกูบา)", en: "If you want to scuba dive" },
        body: {
          th: "ถ้ายังไม่มีบัตรดำน้ำ เลือกทดลองดำน้ำหรือเรียนคอร์สกับครูที่มีใบรับรองจากหน่วยงานสากล ดูสภาพอุปกรณ์และเรือก่อนจอง และบอกโรคประจำตัวให้ครูทราบ อย่าลืมว่าหลังดำสกูบาควรเว้นเวลาก่อนขึ้นเครื่องบินอย่างน้อย 12 ชั่วโมง หรือ 18 ชั่วโมงถ้าดำหลายไดฟ์หรือหลายวัน จึงควรวางวันดำน้ำไว้ก่อนวันเดินทางกลับ",
          en: "If you are not certified, try an intro dive or take a course with an instructor certified by an international agency. Look at the gear and the boat before booking, and tell the instructor about any medical conditions. After scuba, wait at least 12 hours before flying, or 18 hours after multiple dives or days — so plan your dives before travel day.",
        },
      },
      {
        heading: { th: "มารยาทกับปะการัง", en: "Reef manners" },
        body: {
          th: "ห้ามจับ เหยียบ หรือยืนบนปะการัง ระวังตีนกบไม่ให้ไปโดน ไม่ให้อาหารปลา ไม่เก็บอะไรขึ้นมา ใช้ครีมกันแดดที่ไม่ทำร้ายปะการังหรือใส่เสื้อแขนยาวกันแดดแทน และพกขยะกลับทุกชิ้น",
          en: "Never touch, step or stand on coral, and watch where your fins go. Don't feed the fish or take anything out of the water. Use reef-safe sunscreen or wear a long-sleeved rash guard instead, and carry every bit of rubbish back.",
        },
      },
    ],
  },
  {
    slug: "first-time-freediving-koh-adang-guide",
    category: "diving",
    title: {
      th: "ฟรีไดฟ์ครั้งแรกในทะเลหลีเป๊ะ: ต้องรู้อะไรก่อนลงน้ำ",
      en: "Your first freedive in the Koh Lipe area: what to know first",
    },
    excerpt: {
      th: "ฟรีไดฟ์คือการดำน้ำด้วยลมหายใจเดียว เริ่มได้แม้ไม่เคยดำน้ำมาก่อน ถ้าเรียนอย่างถูกวิธีและปลอดภัย",
      en: "Freediving is diving on a single breath. You can start without any diving background — as long as you learn properly and safely.",
    },
    image: "/images/exp-freedive.jpg",
    readMin: 4,
    publishedAt: "2026-11-30",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "เริ่มจากการผ่อนคลาย ไม่ใช่ความลึก", en: "Relaxation first, depth second" },
        body: {
          th: "คลาสเบื้องต้นมักเริ่มจากการฝึกหายใจบนบก การปรับแรงดันหู และการลอยตัวในน้ำตื้น ก่อนค่อยๆ ลงลึกตามความพร้อม เป้าหมายของครั้งแรกคือรู้สึกสบายใต้น้ำ ไม่ใช่ทำสถิติ",
          en: "Beginner sessions usually start with breathing practice on land, equalising your ears and floating in shallow water before going deeper at your own pace. The goal of a first session is feeling calm underwater, not setting records.",
        },
      },
      {
        heading: { th: "กฎความปลอดภัยที่ห้ามข้าม", en: "Safety rules you never skip" },
        body: {
          th: "ห้ามดำคนเดียวเด็ดขาด ต้องมีบัดดี้คอยดูจากผิวน้ำทุกครั้ง ห้ามหายใจเร็วแรงก่อนดำ (hyperventilate) และเรียนกับครูที่มีใบรับรองจากหน่วยงานสากลเท่านั้น",
          en: "Never freedive alone — always have a buddy watching from the surface. Don't hyperventilate before a dive, and learn only with an instructor certified by an international agency.",
        },
      },
      {
        heading: { th: "สุขภาพและการเตรียมตัว", en: "Health and preparation" },
        body: {
          th: "ถ้าเป็นหวัดหรือคัดจมูก ปรับหูจะยากและเสี่ยงบาดเจ็บ ควรเลื่อนไปก่อน แจ้งโรคประจำตัวให้ครูทราบ นอนให้พอ ดื่มน้ำ และกินมื้อเบาๆ ก่อนลงน้ำ",
          en: "With a cold or blocked nose, equalising is hard and can cause injury — postpone. Tell the instructor about any medical conditions, sleep well, drink water and eat light before getting in.",
        },
      },
    ],
  },

  // ---------------------------------------------------------------- Water activities
  {
    slug: "kayak-and-sup-around-koh-lipe",
    category: "water",
    title: {
      th: "พายคายัคและ SUP รอบหลีเป๊ะ: เวลาที่ดีและเรื่องความปลอดภัย",
      en: "Kayak and SUP around Koh Lipe: best times and staying safe",
    },
    excerpt: {
      th: "น้ำใสและอ่าวที่ค่อนข้างสงบทำให้หลีเป๊ะเหมาะกับการพาย ถ้ารู้จังหวะลมและเส้นทางเรือ",
      en: "Clear water and fairly sheltered bays make Lipe great for paddling — if you know the wind and the boat lanes.",
    },
    image: "/images/dest-koh-kood.jpg",
    readMin: 3,
    publishedAt: "2026-11-28",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "พายช่วงไหนดี", en: "When to paddle" },
        body: {
          th: "ช่วงเช้าและช่วงเย็นลมมักเบากว่าและแดดไม่แรง ทะเลเรียบที่สุดในหน้าไฮซีซั่น ส่วนช่วงมรสุมคลื่นลมแรง ไม่ควรพายออกไปไกลฝั่ง",
          en: "Early morning and late afternoon usually bring lighter wind and softer sun. The sea is calmest in high season; during the monsoon wind and waves pick up and you should not paddle far from shore.",
        },
      },
      {
        heading: { th: "ความปลอดภัย", en: "Safety" },
        body: {
          th: "ใส่เสื้อชูชีพทุกครั้ง พายเลียบชายฝั่ง หลบเส้นทางเรือหางยาวและสปีดโบ๊ท ใส่โทรศัพท์ในถุงกันน้ำ และบอกที่พักหรือเพื่อนว่าจะไปไหนและกลับกี่โมง",
          en: "Always wear a life jacket, follow the shoreline and keep clear of longtail and speedboat lanes. Keep your phone in a dry bag and tell your hotel or a friend where you are going and when you will be back.",
        },
      },
      {
        heading: { th: "ไม่พายทับปะการัง", en: "Don't paddle over shallow coral" },
        body: {
          th: "ตอนน้ำลง ปะการังบางจุดอยู่ใกล้ผิวน้ำมาก ไม้พาย ครีบบอร์ด หรือตัวเรืออาจไปกระแทกได้ อย่าจอดหรือลงยืนบนแนวปะการัง ให้ขึ้นฝั่งที่หาดทรายเท่านั้น",
          en: "At low tide some coral sits just below the surface, where paddles, fins and hulls can hit it. Never stop or stand on the reef — land only on sandy beaches.",
        },
      },
      {
        heading: { th: "ข้ามไปเกาะอื่น", en: "Crossing to other islands" },
        body: {
          th: "การพายข้ามไปเกาะอาดังเป็นการพายในทะเลเปิดที่มีกระแสน้ำและเรือผ่าน เหมาะกับคนที่พายเป็นแล้วหรือไปกับไกด์ ถ้าเพิ่งเริ่ม ให้พายเล่นในอ่าวหน้าหาดก่อน",
          en: "Paddling across to Koh Adang means open water with current and boat traffic — for experienced paddlers or with a guide. If you are new, stay inside the bay in front of the beach.",
        },
      },
    ],
  },
  {
    slug: "private-longtail-day-trip-koh-lipe",
    category: "water",
    title: {
      th: "เหมาเรือหางยาวที่หลีเป๊ะ: ไปไหนได้ และต้องตกลงอะไรก่อนออกเรือ",
      en: "Chartering a longtail on Koh Lipe: where to go and what to agree first",
    },
    excerpt: {
      th: "เรือหางยาวส่วนตัวพาไปเกาะและจุดดำน้ำรอบๆ ตามจังหวะของคุณเอง แค่ตกลงรายละเอียดให้ชัดก่อนออกเรือ",
      en: "A private longtail takes you to the nearby islands and reefs at your own pace — just agree the details clearly before you leave.",
    },
    image: "/images/stay-mali.jpg",
    readMin: 3,
    publishedAt: "2026-11-26",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "ทริปแบบไหน", en: "What a day looks like" },
        body: {
          th: "เหมาเรือแบบครึ่งวันหรือเต็มวัน แวะจุดดำน้ำตื้นและหาดบนเกาะรอบๆ เช่น อาดัง ราวี และหินงาม ข้อดีคือเลือกเวลาออกเองได้ ไปก่อนเรือทัวร์รอบใหญ่ และอยู่จุดที่ชอบได้นานกว่า",
          en: "Half or full day, stopping at snorkel spots and beaches on nearby islands such as Adang, Rawi and Hin Ngam. You choose your start time, can beat the bigger tour boats and stay longer where you like.",
        },
      },
      {
        heading: { th: "ตกลงให้ชัดก่อนขึ้นเรือ", en: "Agree before you board" },
        body: {
          th: "คุยให้ชัดว่าจะไปกี่จุด จุดไหนบ้าง กลับกี่โมง ราคารวมอะไร (อุปกรณ์ดำน้ำ เสื้อชูชีพ น้ำดื่ม) และจ่ายเมื่อไร ราคาขึ้นกับระยะทาง ฤดูกาล และจำนวนคน ถามเทียบหลายเจ้าก่อนตัดสินใจ",
          en: "Agree how many stops and which ones, the return time, what is included (snorkel gear, life jackets, drinking water) and when you pay. Prices vary with distance, season and group size, so compare a few boats before deciding.",
        },
      },
      {
        heading: { th: "ความปลอดภัยและกติกาอุทยาน", en: "Safety and park rules" },
        body: {
          th: "เช็กว่ามีเสื้อชูชีพพอทุกคน ถ้าคนขับเรือบอกว่าคลื่นแรงเกินไป ให้เชื่อเขา เกาะรอบๆ อยู่ในเขตอุทยานแห่งชาติตะรุเตา ห้ามเก็บปะการัง เปลือกหอย หรือหิน และพกขยะกลับทั้งหมด",
          en: "Check there are life jackets for everyone, and if the boatman says it is too rough, listen. The surrounding islands are part of Tarutao National Park — take no coral, shells or stones, and bring all rubbish back.",
        },
      },
    ],
  },

  // ---------------------------------------------------------------- Food
  {
    slug: "koh-lipe-food-walking-street-and-seafood",
    category: "food",
    title: {
      th: "กินอะไรที่หลีเป๊ะ: ถนนคนเดิน และสั่งซีฟู้ดยังไงไม่ให้งงตอนจ่าย",
      en: "Eating on Koh Lipe: Walking Street and ordering seafood without surprises",
    },
    excerpt: {
      th: "ร้านส่วนใหญ่อยู่บนถนนคนเดินและริมหาด ซีฟู้ดสดเป็นของเด่น แค่ถามให้ชัดก่อนสั่ง",
      en: "Most places to eat are on Walking Street and along the beaches. Fresh seafood is the highlight — just ask clearly before you order.",
    },
    image: "/images/stay-castaway.jpg",
    readMin: 3,
    publishedAt: "2026-11-24",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "ถนนคนเดิน", en: "Walking Street" },
        body: {
          th: "ถนนคนเดินเชื่อมหาดพัทยากับหาดซันไรส์ มีทั้งอาหารไทย ซีฟู้ด อาหารนานาชาติ ร้านกาแฟ และของกินเล่น ตอนเย็นจะคึกคักที่สุด เดินดูหลายร้านก่อนเลือกได้สบายๆ",
          en: "Walking Street runs between Pattaya Beach and Sunrise Beach with Thai food, seafood, international dishes, cafés and snacks. It is busiest in the evening, and easy to stroll past a few places before choosing.",
        },
      },
      {
        heading: { th: "สั่งซีฟู้ดให้ไม่เซอร์ไพรส์", en: "Ordering seafood without surprises" },
        body: {
          th: "ร้านซีฟู้ดมักวางปลา กุ้ง หมึก บนน้ำแข็งให้เลือก และคิดราคาตามน้ำหนัก ถามราคาต่อกิโลกรัม ให้ชั่งต่อหน้า ถามน้ำหนักและราคารวมก่อนเริ่มทำ และตกลงวิธีปรุงให้ชัด ของสดดูได้จากตาปลาที่ใส เนื้อแน่น ไม่มีกลิ่นคาวแรง",
          en: "Seafood places usually display fish, prawns and squid on ice and charge by weight. Ask the price per kilo, have it weighed in front of you, confirm the weight and total before it is cooked, and agree how it will be prepared. Fresh fish has clear eyes, firm flesh and no strong smell.",
        },
      },
      {
        heading: { th: "เรื่องเล็กที่ช่วยได้", en: "Small things that help" },
        body: {
          th: "พกเงินสดติดตัวไว้บ้าง เพราะบางร้านไม่รับบัตร ถ้าแพ้อาหารทะเลหรืออาหารบางอย่าง บอกพนักงานให้ชัดตั้งแต่ตอนสั่ง และดื่มน้ำบรรจุขวดหรือน้ำที่ร้านกรองแล้ว",
          en: "Carry some cash, as not every place takes cards. If you have a shellfish or other food allergy, say so clearly when ordering, and drink bottled or filtered water.",
        },
      },
    ],
  },

  // ---------------------------------------------------------------- Planning
  {
    slug: "andaman-season-calendar-when-to-visit-lipe",
    category: "planning",
    title: {
      th: "ไปหลีเป๊ะเดือนไหนดี: ปฏิทินฤดูกาลทะเลอันดามันใต้",
      en: "When to visit Koh Lipe: the southern Andaman season calendar",
    },
    excerpt: {
      th: "ฝั่งอันดามันมีสองฤดูชัดเจน รู้ไว้ก่อนจะเลือกวันได้ตรงกับสิ่งที่อยากทำ",
      en: "The Andaman coast has two clear seasons. Knowing them helps you pick dates that match what you want to do.",
    },
    image: "/images/hero-lipe.jpg",
    readMin: 4,
    publishedAt: "2026-11-22",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "ไฮซีซั่น: ประมาณพฤศจิกายน–เมษายน", en: "High season: roughly November to April" },
        body: {
          th: "ทะเลสงบ ฟ้าใส เรือวิ่งหลายรอบต่อวัน เหมาะกับดำน้ำและเที่ยวเกาะ ช่วงปีใหม่ ตรุษจีน และวันหยุดยาวคนจะเยอะเป็นพิเศษ ควรจองการเดินทางและที่พักล่วงหน้า",
          en: "Calm seas, clear skies and several boats a day — the best time for diving and island-hopping. New Year, Chinese New Year and long holidays get especially busy, so book travel and rooms early.",
        },
      },
      {
        heading: { th: "หน้ามรสุม: ประมาณพฤษภาคม–ตุลาคม", en: "Monsoon: roughly May to October" },
        body: {
          th: "ลมมรสุมตะวันตกเฉียงใต้ทำให้คลื่นแรงขึ้นและฝนตกบ่อย เรือวิ่งน้อยรอบลง ร้านและที่พักบางแห่งปิด และบางพื้นที่ของอุทยานแห่งชาติตะรุเตาอาจปิดให้เข้าชม ถ้าไปช่วงนี้ เตรียมใจว่าเรืออาจยกเลิกเพราะสภาพอากาศ",
          en: "The southwest monsoon brings bigger waves and frequent rain. Fewer boats run, some businesses close, and parts of Tarutao National Park may close to visitors. If you go now, be ready for boats to be cancelled due to weather.",
        },
      },
      {
        heading: { th: "ช่วงรอยต่อ", en: "The shoulder months" },
        body: {
          th: "ปลายตุลาคมถึงต้นพฤศจิกายน และปลายเมษายนถึงต้นพฤษภาคม คนน้อยลง แต่สภาพทะเลเปลี่ยนได้ เช็กพยากรณ์ใกล้วันเดินทาง",
          en: "Late October into early November, and late April into early May, are quieter, but conditions can change. Check the forecast close to your dates.",
        },
      },
      {
        heading: { th: "เผื่อเวลาเสมอ", en: "Always leave a buffer" },
        body: {
          th: "ไม่ว่าฤดูไหน การตัดสินใจออกเรือขึ้นกับความปลอดภัยเป็นหลัก อย่าจองไฟลท์ขากลับเวลาเฉียดเกินไป โดยเฉพาะช่วงที่ทะเลมีคลื่น",
          en: "In any season, boats sail only when it is safe. Don't book a return flight too tight, especially when the sea is rough.",
        },
      },
    ],
  },
  {
    slug: "how-many-days-koh-lipe-3d2n-or-4d3n",
    category: "planning",
    title: {
      th: "หลีเป๊ะกี่วันดี: 3 วัน 2 คืน หรือ 4 วัน 3 คืน",
      en: "How many days on Koh Lipe: 3 days or 4?",
    },
    excerpt: {
      th: "วันแรกและวันสุดท้ายหมดไปกับการเดินทางเกือบทั้งวัน วางแผนให้ดีแล้วจะได้เวลาบนเกาะคุ้มที่สุด",
      en: "The first and last days go mostly to travel. Plan around that and you get the most out of your island time.",
    },
    image: "/images/exp-longtail.jpg",
    readMin: 3,
    publishedAt: "2026-11-20",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "3 วัน 2 คืน: เห็นภาพรวม", en: "3 days, 2 nights: the essentials" },
        body: {
          th: "วันแรก บินลงหาดใหญ่ นั่งรถและเรือถึงเกาะช่วงบ่าย เดินเล่นริมหาดและดูพระอาทิตย์ตก วันที่สอง เที่ยวเกาะรอบๆ และดำน้ำตื้นด้วยเรือหางยาว วันที่สาม นั่งเรือรอบเช้ากลับไปขึ้นเครื่องที่หาดใหญ่",
          en: "Day one: fly into Hat Yai, van and boat to the island by afternoon, a beach walk and the sunset. Day two: island-hop and snorkel by longtail. Day three: a morning boat back for your flight out of Hat Yai.",
        },
      },
      {
        heading: { th: "4 วัน 3 คืน: มีวันให้พัก", en: "4 days, 3 nights: room to breathe" },
        body: {
          th: "วันที่เพิ่มมาใช้ได้หลายแบบ เรียนดำน้ำหรือฟรีไดฟ์ พายคายัคช่วงเช้า เดินขึ้นจุดชมวิวบนเกาะอาดัง หรือไม่ทำอะไรเลยนอกจากนอนริมหาด และเป็นวันสำรองถ้าทะเลไม่เป็นใจ",
          en: "Use the extra day for a dive or freediving session, a morning paddle, the viewpoint hike on Koh Adang — or nothing but the beach. It is also a spare day if the sea doesn't cooperate.",
        },
      },
      {
        heading: { th: "ถ้าจะดำสกูบา", en: "If you plan to scuba dive" },
        body: {
          th: "หลังดำสกูบาควรเว้นเวลาก่อนขึ้นเครื่องบิน วางวันดำน้ำไว้กลางทริป ไม่ใช่วันสุดท้าย ทริป 4 วัน 3 คืนจึงเหมาะกับสายดำน้ำมากกว่า",
          en: "You need a gap between scuba diving and flying, so put dive days mid-trip, not on the last day. That makes 4 days, 3 nights the better fit for divers.",
        },
      },
    ],
  },
  {
    slug: "pack-carry-on-only-for-island-trips",
    category: "planning",
    title: {
      th: "จัดกระเป๋าไปหลีเป๊ะ: เบา พอดี ไม่ลืมของสำคัญ",
      en: "Packing for Koh Lipe: light, complete, nothing important forgotten",
    },
    excerpt: {
      th: "ทริปนี้ต่อรถ ต่อเรือ และบางครั้งต้องเดินลุยน้ำขึ้นหาด กระเป๋ายิ่งเบายิ่งสบาย",
      en: "This trip involves a van, a boat and sometimes wading ashore. The lighter your bag, the easier the day.",
    },
    image: "/images/gear-snorkel.jpg",
    readMin: 3,
    publishedAt: "2026-11-18",
    author: AUTHOR,
    sections: [
      {
        heading: { th: "ทำไมต้องเบา", en: "Why light matters" },
        body: {
          th: "ระหว่างทางกระเป๋าต้องขึ้นลงรถ สปีดโบ๊ท และเรือหางยาว บนเกาะทางเดินหลายช่วงเป็นทราย กระเป๋าใบเล็กหรือเป้จึงสะดวกกว่ากระเป๋าล้อลากใบใหญ่",
          en: "Your bag goes on and off a van, a speedboat and a longtail, and many paths on the island are sand. A small bag or backpack is far easier than a big roller case.",
        },
      },
      {
        heading: { th: "ของที่ควรมี", en: "What to bring" },
        body: {
          th: "ชุดว่ายน้ำ เสื้อแขนยาวกันแดดสำหรับลงน้ำ หมวก แว่นกันแดด ครีมกันแดดที่ไม่ทำร้ายปะการัง ถุงกันน้ำ รองเท้าแตะ เสื้อบางๆ สำหรับในรถหรือบนเรือ ยาประจำตัว เงินสดบางส่วน และบัตรประชาชนหรือพาสปอร์ตสำหรับเสียค่าธรรมเนียมอุทยาน",
          en: "Swimwear, a long-sleeved rash guard, hat, sunglasses, reef-safe sunscreen, a dry bag, sandals, a light layer for the van or boat, your medication, some cash, and ID or passport for the national park fee.",
        },
      },
      {
        heading: { th: "ของที่ไม่ต้องขน", en: "What to leave behind" },
        body: {
          th: "เสื้อผ้าเยอะเกินจำเป็น รองเท้าหลายคู่ และของที่หาซื้อบนเกาะได้ เช่น ของใช้เล็กๆ น้อยๆ ส่วนพาวเวอร์แบงก์ให้ถือขึ้นเครื่อง ห้ามใส่กระเป๋าโหลด",
          en: "Too many clothes, several pairs of shoes and small items you can buy on the island. Power banks go in your cabin bag — never in checked luggage.",
        },
      },
    ],
  },
];

export function findArticle(slug: string) {
  return JOURNAL_ARTICLES.find((a) => a.slug === slug);
}
