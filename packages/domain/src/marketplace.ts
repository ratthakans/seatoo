/**
 * SEATOO v10.1 — Unified Sea & Island Marketplace Catalog (Domain Layer, safe for client & server).
 * Covers all 3 commercial pillars:
 *   1. Transfers & Tickets (`transfer`) — Airport↔Island Door-to-Beach, Airport↔Pier Van, Speedboat, Island Hopping Ferry
 *   2. Curated Island Stays (`stay`) — Beachfront villas & coastal resorts derived from RESORTS
 *   3. Sea Experiences (`activity`) — 1–2 operators per type, once signed (Snorkel, Scuba, Freedive, Sunset Longtail)
 *
 * Pre-payment contact masking: no raw partner phone or wa.me links are stored in public catalog items.
 */
import { CONCIERGE } from "./concierge";
import { RESORTS } from "./resorts";
import type { RouteId } from "./routes";
import type { LText } from "./types";

export type CatalogKind = "transfer" | "stay" | "activity";
export type ConfirmationMode = "instant" | "request";
export type PricingUnit = "person" | "boat" | "night" | "group";

export interface CatalogOption {
  id: string;
  name: LText;
  description: LText;
  priceThb: number;
  unit: PricingUnit;
  /** Maximum travellers covered when `unit` is "boat" or "group" (used for Auto Per-Person Math). */
  maxPax?: number;
  tag?: LText;
}

export interface ItineraryStep {
  time: string;
  title: LText;
  detail: LText;
}

export interface CatalogItem {
  slug: string;
  routeId: RouteId;
  kind: CatalogKind;
  /** Sub-category for filters (e.g. "door_to_beach" | "van" | "boat" | "ferry" | "snorkel" | "diving" | "charter" | "resort"). */
  category: string;
  confirmation: ConfirmationMode;
  title: LText;
  subtitle: LText;
  summary: LText;
  image: string;
  gallery: string[];
  priceFrom: number;
  unit: PricingUnit;
  /**
   * Star rating — ONLY from SEATOO verified post-trip reviews, filled in by the server when an item has at
   * least `MIN_REVIEWS_FOR_RATING` reviews (GL-1). Never hard-code a rating or review count in this file.
   */
  rating?: number;
  reviews?: number;
  /**
   * Guests can put this in the cart and pay (GL-2). True only for slugs in `BOOKABLE_SLUGS`: a signed partner
   * contract (and a TAT licence where the law needs one). Otherwise the item is shown with "enquire" only.
   */
  bookable: boolean;
  /**
   * R-24: true on items guests can't book yet. Prices are 0 in the guest view — show "Ask on WhatsApp",
   * never a price, a confirmation time or a partner name.
   */
  priceOnRequest?: boolean;
  duration: LText;
  /** Optional route summary for transfer cards (e.g. "HDY → Pak Bara → Koh Lipe"). */
  routeLabel?: LText;
  /** Primary island zone/beach id (matches IslandRoute.zones[].id, e.g. "pattaya", "sunrise", "sunset", "walking-street"). */
  zoneId?: string;
  /** All island zones this item serves (e.g. transfers drop off to every beach; snorkeling picks up from Pattaya & Sunrise). */
  zoneIds?: string[];
  /** Human-readable zone label shown on cards & PDP (TH/EN). */
  zoneLabel?: LText;
  /** Legacy alias for stay beach filters ("sunrise" | "pattaya"). */
  beachKey?: "sunrise" | "pattaya";
  beachLabel?: LText;
  /** True when covered by SEATOO Seamless Arrival Guarantee. */
  arrivalGuarantee?: boolean;
  /** True when the 5-day Tarutao National Park pass applies (for Smart Park-Fee Deduplication). */
  usesParkPass?: boolean;
  badges: LText[];
  highlights: LText[];
  included: LText[];
  excluded: LText[];
  itinerary: ItineraryStep[];
  meetingPoint: LText;
  weatherPromise: LText;
  cancellationPolicy: LText;
  options: CatalogOption[];
  /** Direct booking href when live instant-booking flow exists (e.g. "/book" or "/r/idyllic-concept"). */
  directBookHref?: string;
  /** Pre-filled resort slug when booking a transfer to this stay. */
  resortSlug?: string;
}

const WEATHER_PROMISE_SEA: LText = {
  th: "หากกัปตันหรือกรมเจ้าท่างดเดินเรือเพราะสภาพอากาศ ทีม SEATOO ติดต่อเพื่อเลื่อนวันหรือคืนเงินตามเงื่อนไข",
  en: "If the captain or Marine Department cancels due to weather, the SEATOO team contacts you to move the date or refund under our terms.",
};

const CANCEL_48H: LText = {
  th: "เลื่อนวันเดินทางหรือยกเลิกฟรีล่วงหน้าอย่างน้อย 48 ชั่วโมงก่อนเวลาออกเดินทาง",
  en: "Free date change or cancellation up to 48 hours before departure.",
};

/** Show a star rating only once an item has this many verified reviews (GL-1). */
export const MIN_REVIEWS_FOR_RATING = 5;

/**
 * Items guests can pay for today (GL-2, owner 2026-12-09). Add a slug ONLY after the partner contract is signed
 * (V-1) and, for stays/packages, the TAT licence is in place (V-2). Everything else is "enquire on WhatsApp".
 */
export const BOOKABLE_SLUGS: ReadonlySet<string> = new Set(["hdy-lipe-roundtrip"]);

type CatalogDraft = Omit<CatalogItem, "bookable">;

const TRANSFER_ITEMS: CatalogDraft[] = [
  {
    slug: "hdy-lipe-roundtrip",
    routeId: "lipe",
    kind: "transfer",
    zoneId: "pattaya",
    zoneIds: ["pattaya", "sunrise", "sunset", "walking-street"],
    zoneLabel: { th: "ส่งถึงทุกหาดบนเกาะหลีเป๊ะ", en: "Drop-off to all Koh Lipe beaches" },
    category: "door_to_beach",
    confirmation: "instant",
    title: {
      th: "รถตู้สนามบินหาดใหญ่ + สปีดโบ๊ท + หางยาว ไป–กลับ เกาะหลีเป๊ะ",
      en: "Hat Yai Airport (HDY) ↔ Koh Lipe Seamless Round-Trip",
    },
    subtitle: {
      th: "ตั๋วใบเดียวครบทุกต่อ · รถตู้ Gate 4 · SEATOO Host ที่ท่าเรือปากบารา · รวมหางยาวถึงหาด",
      en: "One ticket to the beach · Gate 4 van · SEATOO Host at Pak Bara · Longtail included",
    },
    summary: {
      th: "แพ็กเกจของ SEATOO เชื่อมไฟลท์เช้าหาดใหญ่ตรงถึงหน้าหาดรีสอร์ตบนเกาะหลีเป๊ะ พร้อม Seamless Arrival Guarantee (เที่ยวบินที่ร่วมโปรแกรม)",
      en: "SEATOO's flagship door-to-beach pass connecting morning HDY flights directly to your Koh Lipe beachfront — backed by our Seamless Arrival Guarantee.",
    },
    image: "/images/hero-lipe.jpg",
    gallery: ["/images/hero-lipe.jpg", "/images/transfer-van-hdy.jpg", "/images/transfer-speedboat-andaman.jpg"],
    priceFrom: CONCIERGE.pricePerPerson,
    unit: "person",
    duration: { th: "ราว 4 ชม. ต่อเที่ยว · ไป–กลับ", en: "~4 h each way · Round trip" },
    routeLabel: { th: "HDY Gate 4 → ปากบารา → เกาะหลีเป๊ะ", en: "HDY Gate 4 → Pak Bara → Koh Lipe" },
    arrivalGuarantee: true,
    usesParkPass: true,
    badges: [
      { th: "ยืนยันทันที", en: "Instant confirm" },
      { th: "รับประกันตกรอบเรือ", en: "Arrival Guarantee" },
      { th: "จ่ายครั้งเดียว (ค่าอุทยานจ่ายที่ท่าเรือ)", en: "Pay once (park fee paid at the pier)" },
    ],
    highlights: [
      { th: "รถตู้รับที่ Gate 4 สนามบินหาดใหญ่ ตามเที่ยวบินของคุณ", en: "Van pickup at HDY Gate 4, matched to your flight" },
      { th: "SEATOO Host ต้อนรับที่ท่าเรือปากบารา Counter B", en: "SEATOO Host welcome at Pak Bara Pier Counter B" },
      { th: "รวมค่าท่าเรือและเรือหางยาวเทียบส่งถึงหน้าหาดรีสอร์ต (฿50/คน)", en: "Pier fee & pontoon longtail to your resort beach included" },
    ],
    included: [
      { th: "รถตู้ ไป–กลับ สนามบินหาดใหญ่ ↔ ท่าเรือปากบารา", en: "Round-trip van Hat Yai Airport ↔ Pak Bara Pier" },
      { th: "สปีดโบ๊ทไป–กลับ ปากบารา ↔ เกาะหลีเป๊ะ", en: "Round-trip speedboat Pak Bara ↔ Koh Lipe" },
      { th: "ค่าเรือหางยาวรับ–ส่งหน้าหาด + ค่าท่าเรือปากบารา", en: "Koh Lipe longtail to the beach & Pak Bara pier fee" },
      {
        th: "Seamless Arrival Guarantee (เลื่อนเรือ/ที่พักค้างคืนหากไฟลท์ดีเลย์)",
        en: "Seamless Arrival Guarantee (rebooking + overnight cover on flight delay)",
      },
    ],
    excluded: [
      {
        th: "ค่าอุทยานแห่งชาติตะรุเตา (คนไทย ฿40 / ต่างชาติ ฿200 จ่ายที่ท่าเรือ)",
        en: "Tarutao National Park fee (฿200 intl / ฿40 Thai — paid at the pier)",
      },
    ],
    itinerary: [
      {
        time: "HDY Gate 4",
        title: { th: "พบคนขับรถตู้", en: "Meet your van driver" },
        detail: { th: "ออกประตู 4 มองหาป้าย SEATOO (~2 ชม. สู่ปากบารา)", en: "Exit Gate 4 and look for the navy SEATOO sign (~2 h drive)" },
      },
      {
        time: "Pak Bara B",
        title: { th: "เช็กอินกับ Pier Host", en: "Check in at Counter B" },
        detail: {
          th: "รับบอร์ดดิ้งพาส ผ้าเย็น และเดินขึ้นสปีดโบ๊ท (~1.5 ชม.)",
          en: "Collect boarding passes & cold towels, then board speedboat (~1.5 h)",
        },
      },
      {
        time: "Koh Lipe",
        title: { th: "ต่อเรือหางยาวส่งถึงหน้าหาด", en: "Longtail to your beach" },
        detail: { th: "ค่าเรือหางยาวรวมในราคาแล้ว", en: "The longtail is included in the price" },
      },
    ],
    meetingPoint: {
      th: "สนามบินหาดใหญ่ (HDY) ประตู 4 และท่าเรือปากบารา Counter B",
      en: "Hat Yai Airport (HDY) Exit Gate 4 & Pak Bara Pier Counter B",
    },
    weatherPromise: WEATHER_PROMISE_SEA,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "roundtrip-standard",
        name: { th: "ไป–กลับครบวงจร (HDY ↔ หลีเป๊ะ)", en: "Seamless Round-Trip (HDY ↔ Koh Lipe)" },
        description: {
          th: "รวมรถตู้ + สปีดโบ๊ท + หางยาว ไป–กลับ + Arrival Guarantee ขาไป (เที่ยวบินที่ร่วมโปรแกรม)",
          en: "Round-trip van, speedboat & longtail + Arrival Guarantee on the inbound leg (eligible flights)",
        },
        priceThb: CONCIERGE.pricePerPerson,
        unit: "person",
      },
    ],
    directBookHref: "/book",
  },
  {
    slug: "hdy-pak-bara-van",
    routeId: "lipe",
    kind: "transfer",
    zoneId: "pattaya",
    zoneIds: ["pattaya", "sunrise", "sunset", "walking-street"],
    zoneLabel: { th: "เชื่อมต่อเรือทุกหาดบนเกาะหลีเป๊ะ", en: "Connects to all Koh Lipe zones" },
    category: "van",
    confirmation: "instant",
    title: {
      th: "รถตู้ รับ–ส่ง สนามบินหาดใหญ่ (HDY) ↔ ท่าเรือปากบารา",
      en: "Hat Yai Airport (HDY) ↔ Pak Bara Pier Van",
    },
    subtitle: {
      th: "สำหรับผู้ที่มีตั๋วเรือแล้ว · เลือกแบบจอยรถตู้หรือเหมาส่วนตัว 10 ที่นั่ง",
      en: "Already have a boat ticket? Book shared seats or a private 10-seat van",
    },
    summary: {
      th: "บริการรถตู้ปรับอากาศ วิ่งตรงจากประตู 4 สนามบินหาดใหญ่ถึงหน้าอาคารท่าเรือปากบารา หรือขากลับจากปากบาราส่งสนามบินหาดใหญ่",
      en: "Direct air-conditioned van between Hat Yai Airport Gate 4 and Pak Bara Pier terminal — available shared or private.",
    },
    image: "/images/transfer-van-hdy.jpg",
    gallery: ["/images/transfer-van-hdy.jpg", "/images/transfer-speedboat-andaman.jpg"],
    priceFrom: 650,
    unit: "person",
    duration: { th: "ราว 2 ชม. · เที่ยวเดียว", en: "~2 hours · One way" },
    routeLabel: { th: "HDY Gate 4 ↔ ท่าเรือปากบารา", en: "HDY Gate 4 ↔ Pak Bara Pier" },
    badges: [
      { th: "ยืนยันทันที", en: "Instant confirm" },
      { th: "มีแบบเหมาคันส่วนตัว", en: "Private van available" },
    ],
    highlights: [
      { th: "ทีม SEATOO ส่งชื่อคนขับและทะเบียนรถทาง WhatsApp", en: "SEATOO sends the driver name & plate on WhatsApp" },
      { th: "มีทั้งแบบจอยรอบเช้า–บ่าย และแบบเหมาส่วนตัวออกเวลาไหนก็ได้", en: "Choose scheduled shared seats or depart anytime with a private van" },
    ],
    included: [
      { th: "รถตู้ ปรับอากาศ + น้ำมัน + คนขับมืออาชีพ", en: "Air-conditioned commuter van, fuel & driver" },
      { th: "สัมภาระขนาดมาตรฐาน 1 ใบใหญ่ + 1 ใบเล็กต่อท่าน", en: "1 large suitcase + 1 carry-on per traveller" },
    ],
    excluded: [{ th: "ตั๋วสปีดโบ๊ทไปเกาะหลีเป๊ะ", en: "Speedboat ticket to Koh Lipe" }],
    itinerary: [
      {
        time: "Pickup",
        title: { th: "รับที่ประตู 4 สนามบินหาดใหญ่ หรือหน้าท่าเรือปากบารา", en: "Pickup at HDY Gate 4 or Pak Bara terminal" },
        detail: { th: "คนขับถือป้าย SEATOO รอรับตรงเวลา", en: "Driver waits with navy SEATOO sign" },
      },
      {
        time: "+2 h",
        title: { th: "ส่งถึงปลายทางโดยตรง", en: "Direct drop-off" },
        detail: { th: "ส่งหน้าอาคารท่าเรือปากบาราหรือโถงขาออก HDY", en: "Drop-off directly at Pak Bara terminal or HDY Departures" },
      },
    ],
    meetingPoint: { th: "สนามบินหาดใหญ่ Gate 4 หรือ ท่าเรือปากบารา Counter B", en: "Hat Yai Airport Gate 4 or Pak Bara Pier Counter B" },
    weatherPromise: CANCEL_48H,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "shared-oneway",
        name: { th: "จอยรถตู้ (เที่ยวเดียว)", en: "Shared Van (One-Way)" },
        description: { th: "เลือกได้ทั้ง HDY → ปากบารา หรือ ปากบารา → HDY", en: "Choose HDY → Pak Bara or Pak Bara → HDY" },
        priceThb: 650,
        unit: "person",
      },
      {
        id: "private-van-oneway",
        name: { th: "เหมารถตู้ ส่วนตัว (สูงสุด 8 ท่าน)", en: "Private Van (up to 8 pax)" },
        description: {
          th: "ออกเดินทางทันทีที่พร้อม เหมาะสำหรับครอบครัวหรือกลุ่มเพื่อน",
          en: "Depart immediately on your schedule — ideal for families & groups",
        },
        priceThb: 2600,
        unit: "group",
        maxPax: 8,
        tag: { th: "คุ้มสำหรับ 4+ ท่าน", en: "Best for 4+ pax" },
      },
    ],
  },
  {
    slug: "pak-bara-lipe-speedboat",
    routeId: "lipe",
    kind: "transfer",
    zoneId: "pattaya",
    zoneIds: ["pattaya", "sunrise", "sunset", "walking-street"],
    zoneLabel: { th: "โป๊ะหาดพัทยา · ต่อหางยาวทุกโซน", en: "Pattaya pontoon · Longtail to all zones" },
    category: "boat",
    confirmation: "instant",
    title: {
      th: "ตั๋วสปีดโบ๊ท ปากบารา ↔ เกาะหลีเป๊ะ (+ หางยาวถึงหาด)",
      en: "Pak Bara Pier ↔ Koh Lipe Speedboat + Longtail",
    },
    subtitle: {
      th: "ขับรถมาท่าเรือเอง? จองเฉพาะตั๋วสปีดโบ๊ท เช็กอินที่ Counter B",
      en: "Driving to Pak Bara yourself? Book speedboat tickets, check in at Counter B",
    },
    summary: {
      th: "ตั๋วสปีดโบ๊ทมาตรฐานกรมเจ้าท่า รอบ 09:30 / 11:30 / 13:30 เช็กอินกับ SEATOO Host ที่ Counter B รวมค่าท่าเรือและเรือหางยาวขึ้นหาดแล้ว",
      en: "Speedboats at 09:30, 11:30 & 13:30 with SEATOO check-in at Counter B, pier fee & beach longtail included.",
    },
    image: "/images/transfer-speedboat-andaman.jpg",
    gallery: ["/images/transfer-speedboat-andaman.jpg", "/images/hero-lipe.jpg"],
    priceFrom: 900,
    unit: "person",
    duration: { th: "1 ชม. 30 นาที · รอบ 09:30 / 11:30 / 13:30", en: "1 h 30 m · 09:30 / 11:30 / 13:30" },
    routeLabel: { th: "ปากบารา Counter B ↔ เกาะหลีเป๊ะ", en: "Pak Bara Counter B ↔ Koh Lipe" },
    usesParkPass: true,
    badges: [
      { th: "ยืนยันทันที", en: "Instant confirm" },
      { th: "รวมหางยาวขึ้นหาด", en: "Longtail included" },
    ],
    highlights: [
      {
        th: "เช็กอินกับ SEATOO Host ที่ Counter B",
        en: "Check in with the SEATOO Host at Pak Bara Counter B",
      },
      { th: "รวมค่าเรือหางยาวจากโป๊ะส่งหน้าหาด", en: "Pontoon longtail transfer to the beach included" },
    ],
    included: [
      { th: "ตั๋วสปีดโบ๊ท ปากบารา ↔ เกาะหลีเป๊ะ", en: "Speedboat ticket Pak Bara ↔ Koh Lipe" },
      { th: "ค่าธรรมเนียมท่าเรือปากบารา + เรือหางยาวขึ้นหาด", en: "Pak Bara pier fee & Koh Lipe pontoon longtail" },
    ],
    excluded: [{ th: "ค่าอุทยานตะรุเตา (จ่ายที่ท่าเรือ)", en: "Tarutao National Park fee (paid at the pier)" }],
    itinerary: [
      {
        time: "-30 min",
        title: { th: "เช็กอินที่ Counter B ปากบารา", en: "Check in at Pak Bara Counter B" },
        detail: { th: "แสดง QR Code รับสติกเกอร์ขึ้นเรือ", en: "Show your QR pass to collect boarding stickers" },
      },
      {
        time: "+1.5 h",
        title: { th: "ถึงโป๊ะเกาะหลีเป๊ะ ต่อหางยาวขึ้นหาด", en: "Arrive Koh Lipe pontoon & board longtail" },
        detail: { th: "ส่งตรงหาดพัทยาหรือหาดซันไรส์", en: "Direct landing on Pattaya or Sunrise Beach" },
      },
    ],
    meetingPoint: { th: "ท่าเรือปากบารา Counter B (SEATOO Host)", en: "Pak Bara Pier Counter B (SEATOO Host)" },
    weatherPromise: WEATHER_PROMISE_SEA,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "speedboat-oneway",
        name: { th: "สปีดโบ๊ท + หางยาว (เที่ยวเดียว)", en: "Speedboat + Longtail (One-Way)" },
        description: { th: "เลือกได้ทั้ง ปากบารา → หลีเป๊ะ หรือ หลีเป๊ะ → ปากบารา", en: "Valid for Pak Bara → Lipe or Lipe → Pak Bara" },
        priceThb: 900,
        unit: "person",
      },
      {
        id: "speedboat-roundtrip",
        name: { th: "สปีดโบ๊ท + หางยาว (ไป–กลับ)", en: "Speedboat + Longtail (Round-Trip)" },
        description: { th: "ประหยัด ฿150 · เลือกรอบเรือขากลับทีหลังได้ในแอป", en: "Save ฿150 · Pick your return boat slot anytime in-app" },
        priceThb: 1650,
        unit: "person",
        tag: { th: "คุ้มกว่า", en: "Save ฿150" },
      },
    ],
  },
  {
    slug: "lipe-island-hopping-ferry",
    routeId: "lipe",
    kind: "transfer",
    zoneId: "pattaya",
    zoneIds: ["pattaya", "walking-street"],
    zoneLabel: { th: "หาดพัทยา (จุดขึ้นเรือเฟอร์รี่)", en: "Pattaya Beach (Ferry pier)" },
    category: "ferry",
    confirmation: "instant",
    title: {
      th: "สปีดโบ๊ทข้ามเกาะอันดามัน: หลีเป๊ะ ↔ ลันตา / พีพี / ภูเก็ต",
      en: "Andaman Island-Hopping Boat: Koh Lipe ↔ Lanta / Phi Phi / Phuket",
    },
    subtitle: {
      th: "เที่ยวต่อหลายเกาะแบบไร้รอยต่อ (เฉพาะฤดูท่องเที่ยว พ.ย.–เม.ย.)",
      en: "Seamless multi-island speedboat connections (High season Nov–Apr)",
    },
    summary: {
      th: "เชื่อมต่อเส้นทางยอดฮิตทะเลอันดามันจากเกาะหลีเป๊ะตรงไปยังเกาะลันตา เกาะพีพี หรือภูเก็ต ด้วยสปีดโบ๊ทขนาดใหญ่พร้อมลูกเรือดูแลกระเป๋า",
      en: "Connect Koh Lipe directly to Koh Lanta, Koh Phi Phi, or Phuket aboard large multi-engine speedboats with luggage assistance.",
    },
    image: "/images/dest-phi-phi.jpg",
    gallery: ["/images/dest-phi-phi.jpg", "/images/dest-koh-lanta.jpg"],
    priceFrom: 1600,
    unit: "person",
    duration: { th: "3–5 ชม. (ขึ้นอยู่กับเกาะปลายทาง)", en: "3–5 h depending on destination island" },
    routeLabel: { th: "เกาะหลีเป๊ะ ↔ ลันตา · พีพี · ภูเก็ต", en: "Koh Lipe ↔ Lanta · Phi Phi · Phuket" },
    badges: [
      { th: "ยืนยันทันที", en: "Instant confirm" },
      { th: "เที่ยวข้ามเกาะ", en: "Island hopping" },
    ],
    highlights: [
      { th: "ไม่ต้องนั่งรถย้อนกลับฝั่ง ประหยัดเวลาเดินทางทั้งวัน", en: "Skip mainland transfers and sail directly up the Andaman coast" },
      { th: "เช็กอินหน้าหาดพัทยา เกาะหลีเป๊ะ มีทีมยกกระเป๋าขึ้นเรือให้", en: "Easy beachside check-in on Pattaya Beach with luggage handling" },
    ],
    included: [
      { th: "ตั๋วสปีดโบ๊ทเส้นทางที่เลือก + น้ำดื่ม + ชูชีพ", en: "Speedboat seat on chosen route, drinking water & life vest" },
      { th: "สัมภาระ 1 ใบใหญ่ (ไม่เกิน 20 กก.) + 1 กระเป๋าถือ", en: "1 checked bag (20 kg) + 1 carry-on" },
    ],
    excluded: [
      { th: "ค่าหางยาวขึ้น–ลงหน้าโป๊ะ ฿50 และค่ารถต่อจากท่าเรือปลายทาง", en: "฿50 pontoon longtail & onward transfer from destination pier" },
    ],
    itinerary: [
      {
        time: "08:30",
        title: { th: "เช็กอินหน้าหาดพัทยา เกาะหลีเป๊ะ", en: "Check in on Pattaya Beach, Koh Lipe" },
        detail: { th: "แสดง QR Code ก่อนเรือออก 30 นาที", en: "Show QR voucher 30 min before departure" },
      },
      {
        time: "09:00",
        title: { th: "ออกเดินทางสู่เกาะปลายทาง", en: "Sail north along the Andaman islands" },
        detail: {
          th: "แวะส่งตามลำดับ: ลันตา (~3 ชม.) → พีพี (~4 ชม.) → ภูเก็ต (~5 ชม.)",
          en: "Stops at Lanta (~3 h) → Phi Phi (~4 h) → Phuket (~5 h)",
        },
      },
    ],
    meetingPoint: { th: "จุดเช็กอินหาดพัทยา เกาะหลีเป๊ะ (จุดนัด SEATOO)", en: "Pattaya Beach check-in desk, Koh Lipe" },
    weatherPromise: WEATHER_PROMISE_SEA,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "lipe-lanta",
        name: { th: "เกาะหลีเป๊ะ ↔ เกาะลันตา (ศาลาด่าน)", en: "Koh Lipe ↔ Koh Lanta (Saladan)" },
        description: { th: "ใช้เวลาราว 3 ชม. · รอบ 09:00 น.", en: "~3 h sailing · 09:00 departure" },
        priceThb: 1600,
        unit: "person",
      },
      {
        id: "lipe-phiphi",
        name: { th: "เกาะหลีเป๊ะ ↔ เกาะพีพี (ต้นไทร)", en: "Koh Lipe ↔ Koh Phi Phi (Tonsai)" },
        description: { th: "ใช้เวลาราว 4 ชม. · รอบ 09:00 น.", en: "~4 h sailing · 09:00 departure" },
        priceThb: 2050,
        unit: "person",
      },
      {
        id: "lipe-phuket",
        name: { th: "เกาะหลีเป๊ะ ↔ ภูเก็ต (ท่าเรือรัษฎา)", en: "Koh Lipe ↔ Phuket (Rassada Pier)" },
        description: { th: "ใช้เวลาราว 5 ชม. · รอบ 09:00 น.", en: "~5 h sailing · 09:00 departure" },
        priceThb: 2450,
        unit: "person",
      },
    ],
  },
];

const STAY_ITEMS: CatalogDraft[] = RESORTS.map((r) => {
  const isSunrise = r.beach.en.toLowerCase().includes("sunrise");
  return {
    slug: `stay-${r.slug}`,
    routeId: "lipe",
    kind: "stay",
    category: "resort",
    confirmation: "request",
    title: { th: r.name, en: r.name },
    subtitle: r.beach,
    summary: r.summary,
    image: r.image,
    gallery: [r.image, "/images/hero-lipe.jpg", "/images/exp-longtail.jpg"],
    priceFrom: r.pricePerNight,
    unit: "night",
    duration: { th: "เช็กอิน 14:00 · เช็กเอาต์ 11:00", en: "Check-in 14:00 · Check-out 11:00" },
    zoneId: isSunrise ? "sunrise" : "pattaya",
    zoneIds: [isSunrise ? "sunrise" : "pattaya"],
    zoneLabel: r.beach,
    beachKey: isSunrise ? "sunrise" : "pattaya",
    beachLabel: r.beach,
    badges: [
      r.beach,
      { th: "ส่งตรงหน้าหาด", en: "Beachfront drop-off" },
      ...(r.pontoonProtocol === "resort_boat" ? [{ th: "มีเรือรีสอร์ตรับ", en: "Resort boat" }] : []),
    ],
    highlights: [r.dropPoint, ...r.amenities.slice(0, 3)],
    included: [
      ...r.amenities,
      {
        th: "ทีม SEATOO แจ้งเวลาถึงให้รีสอร์ต เมื่อจองรถ–เรือกับ SEATOO",
        en: "SEATOO tells the resort your arrival time when you book the transfer with us",
      },
    ],
    excluded: [
      {
        th: "ค่าอุทยานตะรุเตาและการเดินทาง (สามารถเลือกแพ็กเกจรวมรถ–เรือด้านล่าง)",
        en: "Tarutao park fee & transfers (add seamless transfer option below)",
      },
    ],
    itinerary: [
      { time: "Arrival", title: { th: "เทียบเรือหน้าหาดรีสอร์ต", en: "Beachfront landing" }, detail: r.dropPoint },
      {
        time: "14:00",
        title: { th: "เช็กอินเข้าพัก", en: "Check in to your villa" },
        detail: { th: "ฟร้อนท์เตรียมต้อนรับตามเวลาเรือถึง", en: "Front desk told your arrival time by SEATOO" },
      },
    ],
    meetingPoint: r.dropPoint,
    weatherPromise: {
      th: "หากไฟลท์ดีเลย์จนตกเรือและจองคู่ SEATOO Transfer เราประสานแจ้งรีสอร์ตและดูแลที่พักค้างคืนใกล้ท่าเรือให้",
      en: "Booked the SEATOO transfer? Our team tells your resort when you arrive; the Arrival Guarantee terms apply if an eligible flight misses the last boat.",
    },
    cancellationPolicy: {
      th: "ยืนยันห้องว่างภายใน 2 ชม. · นโยบายยกเลิกขึ้นอยู่กับช่วงฤดูกาลของรีสอร์ต",
      en: "Room confirmed within 2 hours · Seasonal resort cancellation terms apply.",
    },
    options: [
      {
        id: "room-only",
        name: { th: "ห้องพักพร้อมอาหารเช้า (ต่อคืน)", en: "Beachfront Stay + Breakfast (per night)" },
        description: {
          th: "ราคาประมาณการเริ่มต้น ยืนยันห้องว่างกับรีสอร์ตภายใน 2 ชม.",
          en: "Guide nightly rate — confirmed directly with the resort within 2 h",
        },
        priceThb: r.pricePerNight,
        unit: "night",
      },
      {
        id: "transfer-to-resort",
        name: { th: "จองเฉพาะรถ–เรือ SEATOO ส่งตรงหน้ารีสอร์ตนี้", en: "Book SEATOO Transfer Direct to This Resort" },
        description: {
          th: "มีห้องพักแล้ว? จองรถตู้ + สปีดโบ๊ท + หางยาวส่งตรงหน้ารีสอร์ต (ไป–กลับ)",
          en: "Already booked your room? Seamless HDY ↔ Resort Beach round-trip",
        },
        priceThb: CONCIERGE.pricePerPerson,
        unit: "person",
        tag: { th: "ยืนยันทันที", en: "Instant confirm" },
      },
    ],
    directBookHref: `/r/${r.slug}`,
    resortSlug: r.slug,
  };
});

const ACTIVITY_ITEMS: CatalogDraft[] = [
  {
    slug: "lipe-4-island-inner-snorkel",
    routeId: "lipe",
    kind: "activity",
    zoneId: "pattaya",
    zoneIds: ["pattaya", "sunrise"],
    zoneLabel: { th: "รับหน้าหาดพัทยา & ซันไรส์", en: "Pattaya & Sunrise Beach pickup" },
    category: "snorkel",
    confirmation: "instant",
    title: {
      th: "ทริปดำน้ำ 4 เกาะโซนใน (ร่องน้ำจาบัง · หินงาม · ยาง · ราวี)",
      en: "4-Island Inner Reef Snorkel (Jabang · Hin Ngam · Yang · Rawi)",
    },
    subtitle: {
      th: "ปะการังอ่อน 7 สี · น้ำใสว่ายง่ายเหมาะทั้งมือใหม่และครอบครัว",
      en: "Famous 7-colour soft corals · Gentle water ideal for beginners & families",
    },
    summary: {
      th: "เส้นทางไฮไลท์อันดับ 1 ของเกาะหลีเป๊ะ ชมปะการังอ่อนสีชมพู–ม่วงที่ร่องน้ำจาบัง ถ่ายรูปหาดหินดำเกาะหินงาม และพักทานกลางวันบนหาดทรายขาวเกาะราวี",
      en: "Koh Lipe's #1 reef route: float over vibrant pink & purple soft corals at Jabang, explore black polished pebbles on Koh Hin Ngam, and lunch on Koh Rawi.",
    },
    image: "/images/exp-snorkel.jpg",
    gallery: ["/images/exp-snorkel.jpg", "/images/hero-lipe.jpg", "/images/exp-longtail.jpg"],
    priceFrom: 950,
    unit: "person",
    duration: { th: "เต็มวัน · 09:30–16:00 (6.5 ชม.)", en: "Full day · 09:30–16:00 (6.5 h)" },
    usesParkPass: true,
    badges: [
      { th: "ยืนยันทันที", en: "Instant confirm" },
      { th: "เหมาะมือใหม่ & ครอบครัว", en: "Beginner friendly" },
    ],
    highlights: [
      { th: "กัปตันท้องถิ่นที่รู้จังหวะน้ำนิ่งที่ร่องน้ำจาบัง", en: "Local captains who time Jabang for calm slack tide" },
      { th: "รวมหน้ากากดำน้ำ ท่อหายใจ ชูชีพ ข้าวกล่อง ผลไม้ และน้ำดื่ม", en: "Mask, snorkel, life vest, lunch box, seasonal fruit & water included" },
      { th: "รับ–ส่งตรงจากหน้าหาดรีสอร์ตของคุณ", en: "Pickup & drop-off directly on your resort's beach" },
    ],
    included: [
      { th: "เรือหางยาวพร้อมกัปตันท้องถิ่น + น้ำมัน", en: "Longtail boat, local captain & fuel" },
      { th: "อุปกรณ์ดำน้ำ (หน้ากาก, ท่อหายใจ, เสื้อชูชีพ)", en: "Snorkel mask, tube & life jacket" },
      { th: "อาหารกลางวัน ผลไม้ และน้ำดื่ม", en: "Lunch box, fruit & drinking water" },
    ],
    excluded: [{ th: "ค่าอุทยานตะรุเตา (ถ้ามี)", en: "Tarutao park fee (if charged)" }],
    itinerary: [
      {
        time: "09:30",
        title: { th: "รับหน้าหาดรีสอร์ต", en: "Beach pickup" },
        detail: { th: "กัปตันมารับที่หน้าหาดที่พักของคุณ", en: "Captain meets you right on your resort beach" },
      },
      {
        time: "10:00",
        title: { th: "ร่องน้ำจาบัง & เกาะหินงาม", en: "Jabang Soft Corals & Koh Hin Ngam" },
        detail: { th: "ดำน้ำชมปะการังอ่อน 7 สี และถ่ายรูปหินดำเงา", en: "Drift over 7-colour soft corals and walk the glossy black pebble beach" },
      },
      {
        time: "12:30",
        title: { th: "พักทานกลางวันที่เกาะราวี", en: "Beach lunch on Koh Rawi" },
        detail: { th: "หาดทรายขาวเงียบสงบ ร่มรื่น พักผ่อนเล่นน้ำ", en: "Relax under casuarina trees on powdery white sand" },
      },
      {
        time: "14:00",
        title: { th: "เกาะยาง & อ่าวแม่หม้าย เกาะอาดัง", en: "Koh Yang & Koh Adang reefs" },
        detail: { th: "ชมฝูงปลานีโม่และแนวปะการังเขากวางก่อนกลับหลีเป๊ะ", en: "Clownfish gardens & staghorn coral before returning at 16:00" },
      },
    ],
    meetingPoint: { th: "รับตรงหน้าหาดรีสอร์ตของคุณบนเกาะหลีเป๊ะ", en: "Direct pickup from your Koh Lipe resort beach" },
    weatherPromise: WEATHER_PROMISE_SEA,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "join-in",
        name: { th: "Join-in Longtail (จอยทริปกลุ่มเล็ก)", en: "Join-in Small-Group Longtail" },
        description: { th: "กลุ่มเล็กไม่เกิน 10 ท่าน/ลำ รวมอาหารและอุปกรณ์ครบ", en: "Max 10 guests/boat · Lunch & snorkel gear included" },
        priceThb: 950,
        unit: "person",
      },
      {
        id: "private-boat",
        name: { th: "เหมาเรือหางยาวส่วนตัว (สูงสุด 4 ท่าน)", en: "Private Longtail Charter (up to 4 pax)" },
        description: {
          th: "ยืดหยุ่นเวลาเองได้ทุกจุด แวะถ่ายรูปนานเท่าที่ต้องการ",
          en: "Your own pace at every reef — ideal for couples, families & groups",
        },
        priceThb: 2800,
        unit: "boat",
        maxPax: 4,
        tag: { th: "คุ้มสุดเมื่อมา 3–4 ท่าน", en: "Best value for 3–4 pax" },
      },
    ],
  },
  {
    slug: "lipe-outer-islands-snorkel",
    routeId: "lipe",
    kind: "activity",
    zoneId: "pattaya",
    zoneIds: ["pattaya", "sunrise"],
    zoneLabel: { th: "ออกเรือหาดพัทยา & ซันไรส์", en: "Pattaya & Sunrise departure" },
    category: "snorkel",
    confirmation: "instant",
    title: {
      th: "ทริปดำน้ำโซนนอก (เกาะรอกลอย · เกาะดง · อ่าวลิง · หินซ้อน)",
      en: "Outer Islands Reef Adventure (Koh Rokroy · Dong · Hin Sorn)",
    },
    subtitle: {
      th: "น้ำใสมรกตระดับมัลดีฟส์ · แนวปะการังสมบูรณ์ที่สุดในตะรุเตา",
      en: "Emerald shallows and outer coral walls of Tarutao",
    },
    summary: {
      th: "ออกไกลขึ้นอีกนิดเพื่อสัมผัสทะเลด้านนอกของอุทยานตะรุเตา ชมโขดหินซ้อนอันโด่งดัง ดำน้ำเกาะผึ้ง และน้ำสีฟ้ามรกตที่เกาะรอกลอย",
      en: "Venture further out into Tarutao's outer waters: iconic stacked boulders at Koh Hin Sorn, abundant coral at Koh Phueng, and emerald sandbars at Koh Rokroy.",
    },
    image: "/images/dest-koh-tao.jpg",
    gallery: ["/images/dest-koh-tao.jpg", "/images/exp-snorkel.jpg"],
    priceFrom: 1200,
    unit: "person",
    duration: { th: "เต็มวัน · 09:00–16:30 (7.5 ชม.)", en: "Full day · 09:00–16:30 (7.5 h)" },
    usesParkPass: true,
    badges: [{ th: "ยืนยันทันที", en: "Instant confirm" }],
    highlights: [
      { th: "เกาะรอกลอย น้ำใสระดับเห็นเงาเรือลอยบนทราย", en: "Koh Rokroy's crystal emerald lagoon & viewpoint" },
      { th: "5 จุดดำน้ำโซนนอก", en: "5 outer-zone reef & island stops" },
    ],
    included: [
      { th: "เรือหางยาว + กัปตันท้องถิ่น + อุปกรณ์ดำน้ำครบชุด", en: "Longtail boat, local captain & full snorkel kit" },
      { th: "อาหารกลางวัน ผลไม้ และน้ำดื่ม", en: "Lunch box, fruit & drinking water" },
    ],
    excluded: [{ th: "ค่าอุทยานตะรุเตา (ถ้ามี)", en: "Tarutao park fee (if charged)" }],
    itinerary: [
      {
        time: "09:00",
        title: { th: "ออกเดินทางสู่เกาะหินซ้อน", en: "Sail to Koh Hin Sorn" },
        detail: { th: "ถ่ายรูปแลนด์มาร์กหินสี่เหลี่ยมซ้อนกันกลางทะเล", en: "See the iconic balancing granite boulders" },
      },
      {
        time: "11:00",
        title: { th: "เกาะดง & เกาะผึ้ง", en: "Koh Dong & Koh Phueng reefs" },
        detail: { th: "ดำน้ำชมปะการังแข็งและปะการังอ่อนหนาแน่น", en: "Snorkel rich hard & soft coral gardens" },
      },
      {
        time: "13:00",
        title: { th: "เกาะรอกลอย (ทานกลางวัน & จุดชมวิว)", en: "Koh Rokroy lunch & viewpoint" },
        detail: { th: "เดินขึ้นจุดชมวิว 5 นาที ชมทะเลสีมรกต", en: "5-min walk to the emerald lagoon overlook" },
      },
    ],
    meetingPoint: { th: "รับตรงหน้าหาดรีสอร์ตของคุณบนเกาะหลีเป๊ะ", en: "Direct pickup from your Koh Lipe resort beach" },
    weatherPromise: WEATHER_PROMISE_SEA,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "outer-join",
        name: { th: "Join-in โซนนอก (กลุ่มเล็ก)", en: "Join-in Outer Islands" },
        description: { th: "กลุ่มเล็กไม่เกิน 10 ท่าน รวมอุปกรณ์และอาหารกลางวัน", en: "Small group (max 10) with gear & lunch" },
        priceThb: 1200,
        unit: "person",
      },
      {
        id: "outer-private",
        name: { th: "เหมาเรือส่วนตัวโซนนอก (สูงสุด 4 ท่าน)", en: "Private Longtail Outer Zone (up to 4 pax)" },
        description: { th: "เป็นส่วนตัวเต็มวัน ปรับเวลาแต่ละเกาะได้ตามใจ", en: "Private boat all day — customize time at every island" },
        priceThb: 3400,
        unit: "boat",
        maxPax: 4,
        tag: { th: "คุ้มสำหรับ 3–4 ท่าน", en: "Best for 3–4 pax" },
      },
    ],
  },
  {
    slug: "lipe-sunset-longtail-charter",
    routeId: "lipe",
    kind: "activity",
    zoneId: "sunset",
    zoneIds: ["sunset", "sunrise", "pattaya"],
    zoneLabel: { th: "หาดซันเซ็ต · จุดชมพระอาทิตย์ตก", en: "Sunset Beach · Golden-hour route" },
    category: "charter",
    confirmation: "instant",
    title: {
      th: "เหมาเรือหางยาวส่วนตัว ชมพระอาทิตย์ตก & แวะว่ายน้ำอ่าวลับ",
      en: "Private Golden-Hour Sunset Longtail Charter",
    },
    subtitle: {
      th: "ล่องเรือ 3 ชม. รอบเกาะอาดัง & หาดซันเซ็ต พร้อมมะพร้าวแช่เย็น",
      en: "3-hour private sunset cruise around Koh Adang & Secret Cove with chilled coconuts",
    },
    summary: {
      th: "ประสบการณ์สุดโรแมนติกบนเกาะหลีเป๊ะ เหมากัปตันส่วนตัวล่องเรือช่วงแสงเย็น แวะว่ายน้ำอ่าวเงียบๆ แล้วลอยลำชมพระอาทิตย์ตกกลางทะเลอันดามัน",
      en: "Koh Lipe's most memorable evening: private wooden longtail, quiet cove swim stop, and front-row golden-hour sunset views over the Andaman.",
    },
    image: "/images/exp-longtail.jpg",
    gallery: ["/images/exp-longtail.jpg", "/images/hero-lipe.jpg"],
    priceFrom: 2400,
    unit: "boat",
    duration: { th: "3 ชม. · 15:30–18:30", en: "3 hours · 15:30–18:30" },
    badges: [
      { th: "เรือส่วนตัว", en: "Private boat" },
      { th: "ยืนยันทันที", en: "Instant confirm" },
    ],
    highlights: [
      { th: "เรือไม้หางยาวส่วนตัวเฉพาะกลุ่มคุณ (สูงสุด 4 ท่าน)", en: "Private traditional longtail exclusively for your group (up to 4)" },
      { th: "เสิร์ฟมะพร้าวสดแช่เย็นและผลไม้ตามฤดูกาลบนเรือ", en: "Chilled fresh coconuts & tropical fruit served onboard" },
    ],
    included: [
      { th: "เรือหางยาวส่วนตัว + กัปตัน + น้ำมัน 3 ชั่วโมง", en: "3-hour private longtail boat, captain & fuel" },
      { th: "มะพร้าวแช่เย็น ผลไม้ น้ำดื่ม และอุปกรณ์ดำน้ำตื้น", en: "Chilled coconuts, fruit, water & snorkel masks" },
    ],
    excluded: [{ th: "เครื่องดื่มแอลกอฮอล์ (สามารถนำขึ้นเรือเองได้)", en: "Alcoholic drinks (BYO welcome onboard)" }],
    itinerary: [
      {
        time: "15:30",
        title: { th: "รับหน้าหาดรีสอร์ต", en: "Pickup on your beach" },
        detail: { th: "ออกล่องเรือไปทางอ่าวสงบฝั่งเกาะอาดัง", en: "Cruise toward quiet coves off Koh Adang" },
      },
      {
        time: "16:15",
        title: { th: "แวะว่ายน้ำ & ดำน้ำตื้นอ่าวลับ", en: "Swim & snorkel at Secret Cove" },
        detail: { th: "แสงบ่ายอ่อนๆ น้ำใสสงบไร้ผู้คน", en: "Golden afternoon light in a peaceful bay" },
      },
      {
        time: "17:45",
        title: { th: "ชมพระอาทิตย์ตกกลางทะเล", en: "Andaman sunset drift" },
        detail: { th: "เสิร์ฟมะพร้าวเย็นก่อนส่งกลับหน้าหาด 18:30", en: "Chilled coconuts as the sun dips, back on shore by 18:30" },
      },
    ],
    meetingPoint: { th: "รับตรงหน้าหาดรีสอร์ตของคุณบนเกาะหลีเป๊ะ", en: "Direct pickup from your Koh Lipe resort beach" },
    weatherPromise: WEATHER_PROMISE_SEA,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "sunset-standard",
        name: { th: "เรือส่วนตัว Sunset (1–4 ท่าน)", en: "Private Sunset Boat (1–4 pax)" },
        description: { th: "รวมมะพร้าวสดแช่เย็น ผลไม้ และอุปกรณ์ดำน้ำตื้น", en: "Includes chilled coconuts, fruit & snorkel gear" },
        priceThb: 2400,
        unit: "boat",
        maxPax: 4,
      },
      {
        id: "sunset-deluxe",
        name: { th: "Sunset Deluxe + เซตทาปาสริมทะเล (1–4 ท่าน)", en: "Sunset Deluxe + Coastal Tapas Basket (1–4 pax)" },
        description: {
          th: "เพิ่มเซตอาหารว่างและน้ำผลไม้สดจัดสวยสำหรับโอกาสพิเศษ",
          en: "Adds artisanal coastal snacks & fresh juices for special occasions",
        },
        priceThb: 3200,
        unit: "boat",
        maxPax: 4,
        tag: { th: "สำหรับคู่รัก", en: "Couples pick" },
      },
    ],
  },
  {
    slug: "lipe-scuba-discover-fun-dive",
    routeId: "lipe",
    kind: "activity",
    zoneId: "walking-street",
    zoneIds: ["walking-street", "pattaya"],
    zoneLabel: { th: "ถนนคนเดิน & หาดพัทยา", en: "Walking Street & Pattaya Beach" },
    category: "diving",
    confirmation: "request",
    title: {
      th: "ดำน้ำลึก Scuba Diving เกาะหลีเป๊ะ (2-Tank Fun Dive / มือใหม่ Discover)",
      en: "Koh Lipe Scuba Diving — 2-Tank Fun Dive or Beginner Discover",
    },
    subtitle: {
      th: "ไดฟ์กลุ่มเล็ก · อัตราส่วนไกด์สูงสุด 4:1 (มือใหม่ 2:1)",
      en: "Small groups (max 4:1 certified, 2:1 beginners)",
    },
    summary: {
      th: "ดำน้ำลึกจุดดังอย่าง Stonehenge, 8 Mile Rock หรือแนวปะการังเกาะอาดัง ดูแลโดยครูสอนดำน้ำ ทั้งสำหรับผู้มีบัตรและมือใหม่ที่อยากลองครั้งแรก",
      en: "Dive well-known Andaman sites like Stonehenge, 8 Mile Rock, or Koh Adang reefs with dive instructors — for certified divers and first-timers alike.",
    },
    image: "/images/exp-freedive.jpg",
    gallery: ["/images/exp-freedive.jpg", "/images/exp-snorkel.jpg"],
    priceFrom: 3200,
    unit: "person",
    duration: { th: "ครึ่งวัน · 08:30–13:30 (2 ไดฟ์)", en: "Half day · 08:30–13:30 (2 dives)" },
    usesParkPass: true,
    badges: [{ th: "ยืนยันใน 2 ชม.", en: "Confirm in 2 h" }],
    highlights: [
      { th: "รวมอุปกรณ์ Scuba ครบชุด + ไดฟ์คอมพิวเตอร์ + ครูผู้ดูแลกลุ่มเล็ก", en: "Full scuba kit, dive computer & small-group PADI guide included" },
      { th: "เลือกจุดดำน้ำตามสภาพทะเลและน้ำในวันนั้น", en: "Site selection adapted daily to real tide & visibility" },
    ],
    included: [
      { th: "เรือดำน้ำ + 2 ถังอากาศ + อุปกรณ์ Scuba ครบชุด", en: "Dive boat, 2 tanks & complete scuba equipment" },
      { th: "ไกด์/ครูสอนดำน้ำ + อาหารว่างและน้ำดื่มบนเรือ", en: "Dive guide/instructor, snacks & water onboard" },
    ],
    excluded: [{ th: "ค่าอุทยานตะรุเตา (ถ้ามี)", en: "Tarutao park fee (if charged)" }],
    itinerary: [
      {
        time: "08:30",
        title: { th: "เช็กอุปกรณ์และบรีฟความปลอดภัย", en: "Gear fitting & safety briefing" },
        detail: { th: "ทดลองขนาดชุดและฟังแผนจุดดำน้ำ", en: "Equipment check and dive site briefing" },
      },
      {
        time: "09:15",
        title: { th: "Dive 1 & พักบนเรือ", en: "Dive 1 & surface interval" },
        detail: { th: "ดำน้ำจุดแรก ~45 นาที พักจิบชา/ผลไม้บนเรือ", en: "45-min first reef dive followed by fruit & tea onboard" },
      },
      {
        time: "11:30",
        title: { th: "Dive 2 & กลับเกาะหลีเป๊ะ", en: "Dive 2 & return to shore" },
        detail: { th: "ดำน้ำจุดที่ 2 แล้วกลับถึงฝั่ง 13:30 น.", en: "Second dive site, back on Koh Lipe by 13:30" },
      },
    ],
    meetingPoint: {
      th: "จุดนัดพบบนหาดซันไรส์ / หาดพัทยา (แจ้งพิกัดชัดเจนหลังยืนยัน)",
      en: "Sunrise / Pattaya Beach dive pier (exact pin sent upon confirmation)",
    },
    weatherPromise: WEATHER_PROMISE_SEA,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "fun-dive-2tank",
        name: { th: "2-Tank Fun Dive (สำหรับผู้มีบัตรดำน้ำ)", en: "2-Tank Fun Dive (Certified Divers)" },
        description: { th: "รวมอุปกรณ์ครบชุดและไกด์กลุ่มเล็กไม่เกิน 4 ท่าน", en: "Full gear & small-group Divemaster (max 4:1)" },
        priceThb: 3200,
        unit: "person",
      },
      {
        id: "discover-scuba",
        name: { th: "Discover Scuba Diving (มือใหม่ไม่มีบัตร · 2 ไดฟ์)", en: "Discover Scuba (Beginners · 2 Dives)" },
        description: {
          th: "ฝึกพื้นฐานในน้ำตื้นก่อนลงแนวปะการังจริง ครูดูแล 2:1",
          en: "Shallow-water skills + 2 guided reef dives (max 2:1 instructor ratio)",
        },
        priceThb: 3800,
        unit: "person",
        tag: { th: "ไม่ต้องมีบัตร", en: "No cert needed" },
      },
    ],
  },
  {
    slug: "lipe-adang-freedive-kayak",
    routeId: "lipe",
    kind: "activity",
    zoneId: "sunrise",
    zoneIds: ["sunrise", "sunset"],
    zoneLabel: { th: "หาดซันไรส์ฝั่งเหนือ · ตรงข้ามเกาะอาดัง", en: "North Sunrise Beach · Facing Koh Adang" },
    category: "water_sports",
    confirmation: "instant",
    title: {
      th: "พายเรือคายัคใส + Freedive เบื้องต้น ข้ามไปเกาะอาดังยามเช้า",
      en: "Koh Adang Crystal Kayak & Guided Reef Freedive",
    },
    subtitle: {
      th: "ช่วงเช้าน้ำเรียบใสที่สุด · รวมภาพถ่ายใต้น้ำและโดรน/GoPro",
      en: "Calm morning glass water · Includes underwater reef photos",
    },
    summary: {
      th: "กิจกรรมสายชิลและสายถ่ายภาพ พายคายัคใสจากหาดซันไรส์ข้ามช่องแคบไปอ่าวเงียบของเกาะอาดัง พร้อมไกด์สอนกลั้นหายใจและดำน้ำตื้นถ่ายภาพใต้น้ำ",
      en: "Paddle a crystal kayak across the calm morning channel from Sunrise Beach to Koh Adang's quiet reefs with a guide and underwater photo session.",
    },
    image: "/images/exp-kayak-adang.jpg",
    gallery: ["/images/exp-kayak-adang.jpg", "/images/exp-freedive.jpg"],
    priceFrom: 1800,
    unit: "person",
    duration: { th: "ครึ่งวันเช้า · 08:30–12:00 (3.5 ชม.)", en: "Morning · 08:30–12:00 (3.5 h)" },
    badges: [
      { th: "ยืนยันทันที", en: "Instant confirm" },
      { th: "รวมภาพถ่ายใต้น้ำ", en: "Photos included" },
    ],
    highlights: [
      { th: "พายเรือคายัคใสช่วงเช้าที่คลื่นเรียบและแสงสวยที่สุด", en: "Crystal-clear kayaks timed for calm morning light" },
      { th: "ไกด์ดูแลใกล้ชิดสูงสุด 4 ท่าน พร้อมส่งไฟล์ภาพใต้น้ำหลังจบทริป", en: "Small group (max 4) with edited underwater GoPro photos included" },
    ],
    included: [
      { th: "เรือคายัคใส + ไม้พาย + กระเป๋ากันน้ำ + ฟินและหน้ากาก", en: "Crystal kayak, dry bag, fins & low-volume mask" },
      { th: "ไกด์นำทาง + ภาพถ่ายใต้น้ำ + น้ำดื่มเย็น", en: "Guide, underwater photos & chilled water" },
    ],
    excluded: [{ th: "อาหารกลางวัน", en: "Lunch" }],
    itinerary: [
      {
        time: "08:30",
        title: { th: "รวมตัวที่หาดซันไรส์", en: "Meet on Sunrise Beach" },
        detail: { th: "แนะนำการพายและเตรียมอุปกรณ์กันน้ำ", en: "Quick paddling & reef briefing" },
      },
      {
        time: "09:00",
        title: { th: "พายข้ามไปแนวปะการังเกาะอาดัง", en: "Paddle to Koh Adang reef" },
        detail: { th: "ดำน้ำถ่ายภาพกับฝูงปลาและปะการังน้ำตื้น", en: "Guided snorkel/freedive & photo session" },
      },
      {
        time: "12:00",
        title: { th: "กลับหาดซันไรส์ & รับไฟล์ภาพ", en: "Return & receive photos" },
        detail: { th: "ส่งไฟล์ภาพคมชัดผ่าน AirDrop / ลิงก์ทันที", en: "Photos shared via AirDrop or cloud link" },
      },
    ],
    meetingPoint: { th: "หาดซันไรส์ เกาะหลีเป๊ะ (แจ้งจุดนัดหลังจอง)", en: "Sunrise Beach, Koh Lipe (exact beach pin sent upon booking)" },
    weatherPromise: WEATHER_PROMISE_SEA,
    cancellationPolicy: CANCEL_48H,
    options: [
      {
        id: "kayak-small-group",
        name: { th: "ทริปกลุ่มเล็ก (สูงสุด 4 ท่าน)", en: "Small-Group Guided (max 4 pax)" },
        description: { th: "รวมเรือคายัคใส อุปกรณ์ และไฟล์ภาพใต้น้ำ", en: "Includes crystal kayak, gear & underwater photos" },
        priceThb: 1800,
        unit: "person",
      },
      {
        id: "kayak-private",
        name: { th: "ไพรเวทไกด์ + คายัคส่วนตัว (สูงสุด 4 ท่าน)", en: "Private Guide + Kayaks (up to 4 pax)" },
        description: { th: "ถ่ายรูปและดำน้ำแบบส่วนตัวเต็มที่ ไม่ต้องรอใคร", en: "Private pace & dedicated underwater photography" },
        priceThb: 4200,
        unit: "group",
        maxPax: 4,
        tag: { th: "คุ้มสำหรับ 3–4 ท่าน", en: "Best for 3–4 pax" },
      },
    ],
  },
];

/** Badges/tags that promise an instant booking — wrong on an item guests can't book yet (GL-2). */
const isInstantPromise = (t: LText) => /instant confirm/i.test(t.en);

export const MARKETPLACE_CATALOG: CatalogItem[] = [...TRANSFER_ITEMS, ...STAY_ITEMS, ...ACTIVITY_ITEMS].map((draft) => {
  const bookable = BOOKABLE_SLUGS.has(draft.slug);
  if (bookable) return { ...draft, bookable };
  return {
    ...draft,
    bookable,
    badges: draft.badges.filter((b) => !isInstantPromise(b)),
    options: draft.options.map((o) => (o.tag && isInstantPromise(o.tag) ? { ...o, tag: undefined } : o)),
  };
});

/**
 * R-24 (owner rule: no partner names or prices before the contract is signed). What guests may see of an item:
 * - bookable → as is;
 * - unsigned stay → hidden (every stay is a named resort);
 * - other unsigned items → no prices (`priceOnRequest`), confirmation shown as "request".
 */
export function guestCatalogView(item: CatalogItem): CatalogItem | null {
  if (item.bookable) return item;
  if (item.kind === "stay") return null;
  return {
    ...item,
    priceOnRequest: true,
    priceFrom: 0,
    confirmation: "request",
    // A2: no partner signed = no promises: no guarantee badge, no cancellation / weather refund terms
    arrivalGuarantee: false,
    cancellationPolicy: { th: "สอบถามเงื่อนไขทาง WhatsApp ก่อนจอง", en: "Ask us on WhatsApp for the terms before booking" },
    subtitle: dropPromises(item.subtitle),
    badges: item.badges.filter((b) => !isUnsignedPromise(b)),
    highlights: item.highlights.filter((h) => !isUnsignedPromise(h)),
    options: item.options.map((o) => ({
      ...o,
      priceThb: 0,
      description: dropPromises(o.description),
      tag: o.tag && isUnsignedPromise(o.tag) ? undefined : o.tag,
    })),
  };
}

/** Promises only a signed partner can keep: guide ratios ("max 4:1") and confirmation times ("Confirm in 2 h"). */
const PROMISE = /\d\s*:\s*\d|confirm in|ยืนยันใน|ยืนยันภายใน/i;
const isUnsignedPromise = (t: LText) => PROMISE.test(t.en) || PROMISE.test(t.th);

/** Removes " · "-separated parts and "(…)" asides that hold such a promise. */
function dropPromises(t: LText): LText {
  const clean = (s: string) =>
    s
      .replace(/\s*\([^)]*\)/g, (m) => (PROMISE.test(m) ? "" : m))
      .split(/\s+·\s+/)
      .filter((part) => !PROMISE.test(part))
      .join(" · ")
      .trim();
  return { th: clean(t.th), en: clean(t.en) };
}

/** Public item page / API: undefined for items guests must not see. */
export function findGuestCatalogItem(slug: string): CatalogItem | undefined {
  const item = findCatalogItem(slug);
  return (item && guestCatalogView(item)) ?? undefined;
}

export function isBookable(slug: string): boolean {
  return BOOKABLE_SLUGS.has(slug);
}

export interface CatalogFilter {
  route?: RouteId | string;
  kind?: CatalogKind | "all";
  /** Island zone/beach id filter (e.g. "pattaya", "sunrise", "sunset", "walking-street"). */
  zone?: string;
  /** Legacy stay beach filter alias ("sunrise" | "pattaya"). */
  beach?: "all" | "sunrise" | "pattaya";
  q?: string;
  /**
   * Contextual White-Label Protection (v10.1):
   * When a guest enters through a partner resort link (`/r/[resort]`),
   * hide competitor stays (`kind === "stay"`) so we never cannibalize the resort that referred the guest!
   */
  whiteLabelResort?: string;
  /** Backoffice only: the full internal catalog (unsigned partners, real prices). Default: the guest view (R-24). */
  includeUnsigned?: boolean;
}

export function listCatalog(filter: CatalogFilter = {}): CatalogItem[] {
  const all = listCatalogRaw(filter);
  if (filter.includeUnsigned) return all;
  return all.map(guestCatalogView).filter((i): i is CatalogItem => i !== null);
}

function listCatalogRaw(filter: CatalogFilter): CatalogItem[] {
  const route = filter.route ?? "lipe";
  const q = filter.q?.trim().toLowerCase() ?? "";
  const zoneFilter = filter.zone && filter.zone !== "all" ? filter.zone : undefined;
  return MARKETPLACE_CATALOG.filter((item) => {
    if (item.routeId !== route) return false;
    if (filter.whiteLabelResort && item.kind === "stay") return false;
    if (filter.kind && filter.kind !== "all" && item.kind !== filter.kind) return false;
    if (zoneFilter) {
      const matchesZone = item.zoneId === zoneFilter || Boolean(item.zoneIds?.includes(zoneFilter)) || item.beachKey === zoneFilter;
      if (!matchesZone) return false;
    } else if (filter.beach && filter.beach !== "all" && item.kind === "stay" && item.beachKey !== filter.beach) {
      return false;
    }
    if (q) {
      const hay =
        `${item.title.en} ${item.title.th} ${item.subtitle.en} ${item.subtitle.th} ${item.summary.en} ${item.summary.th} ${item.zoneLabel?.th ?? ""} ${item.zoneLabel?.en ?? ""} ${item.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function findCatalogItem(slug: string): CatalogItem | undefined {
  return MARKETPLACE_CATALOG.find((item) => item.slug === slug);
}

/**
 * Auto Per-Person Math (v10.1):
 * Calculates the effective price per traveller for any package option given `pax`.
 * For "boat" / "group" charters, splits total across `pax` (clamped to `maxPax` when provided).
 */
export function perPersonPrice(option: CatalogOption, pax: number): { totalThb: number; perPersonThb: number; boatsNeeded: number } {
  const n = Math.max(1, Math.floor(pax));
  if (option.unit === "boat" || option.unit === "group") {
    const cap = Math.max(1, option.maxPax ?? 4);
    const boatsNeeded = Math.ceil(n / cap);
    const totalThb = option.priceThb * boatsNeeded;
    return { totalThb, perPersonThb: Math.round(totalThb / n), boatsNeeded };
  }
  const totalThb = option.priceThb * n;
  return { totalThb, perPersonThb: option.priceThb, boatsNeeded: 1 };
}
