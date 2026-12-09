/**
 * Island routes (plan v9, I-1): one system, many routes. Each island is data, not a separate product.
 *
 * Status: `live` = bookable · `soon` = on the launch plan, information + waitlist · `info` = travel
 * information only, not on the launch plan and no waitlist (Koh Chang — owner 2026-12-09: you can drive
 * onto it, so it is not the problem SEATOO solves).
 *
 * Only `status: "live"` routes can be booked. A route goes live only after the on-site checklist in
 * plan v9 §4 is done (boat contract + real timetable, driver, Host, verified flight schedule, ...).
 * Until then a route is general information + a waitlist — never add timetables, prices or partner
 * names for a "soon" route. Airport and pier lines are the usual way there and still need checking
 * on site before launch.
 *
 * Safe to import from client components.
 */
import type { LText } from "./types";

export type RouteId = "lipe" | "chang" | "phangan" | "tao" | "kood" | "mak" | "phiphi" | "yaonoi";
export type Region = "andaman" | "gulf" | "east";
export type RouteStatus = "live" | "soon" | "info";

/** Distinct beach / area zone on an island (e.g. Pattaya Beach on Koh Lipe, Kai Bae / White Sand on Koh Chang). */
export interface IslandZone {
  id: string;
  name: LText;
  vibe: LText;
  transferNote?: LText;
}

export interface IslandRoute {
  id: RouteId;
  island: LText;
  province: LText;
  region: Region;
  /** Launch wave (plan v9 §2). None for `info` routes. */
  wave?: 1 | 2;
  status: RouteStatus;
  /** Airport(s) guests usually fly into (IATA). */
  airports: { code: string; name: LText }[];
  /** Usual mainland pier / way across. */
  pier: LText;
  summary: LText;
  /** Real beach / area zones on this island so guests can filter stays, activities & drop-offs accurately. */
  zones: IslandZone[];
  /** Open water near the island, for the sea forecast (V-8). */
  seaCoords: { latitude: number; longitude: number };
}

export const DEFAULT_ROUTE: RouteId = "lipe";

export const ROUTES: IslandRoute[] = [
  {
    id: "lipe",
    island: { th: "เกาะหลีเป๊ะ", en: "Koh Lipe" },
    province: { th: "สตูล", en: "Satun" },
    region: "andaman",
    wave: 1,
    status: "live",
    airports: [{ code: "HDY", name: { th: "หาดใหญ่", en: "Hat Yai" } }],
    pier: { th: "ท่าเรือปากบารา", en: "Pak Bara pier" },
    summary: {
      th: "ทะเลใส ปะการังสวย ปลายสุดอันดามัน ลงเครื่องที่หาดใหญ่ ต่อรถไปปากบารา แล้วสปีดโบ๊ทถึงเกาะ",
      en: "Clear water and reefs at the far south of the Andaman. Fly into Hat Yai, drive to Pak Bara, speedboat to the island.",
    },
    zones: [
      {
        id: "pattaya",
        name: { th: "หาดพัทยา", en: "Pattaya Beach" },
        vibe: { th: "คึกคัก · ใกล้ถนนคนเดิน · จุดโป๊ะสปีดโบ๊ทหลัก", en: "Lively · Walking Street · Main speedboat pontoon" },
        transferNote: { th: "เรือหางยาวส่งหน้าหาดพัทยา 3 นาทีจากโป๊ะ", en: "3-min longtail hop from the main pontoon" },
      },
      {
        id: "sunrise",
        name: { th: "หาดซันไรส์", en: "Sunrise Beach" },
        vibe: { th: "น้ำใสสีเทอร์ควอยซ์ · ชมพระอาทิตย์ขึ้น · ดำน้ำตื้นหน้าหาด", en: "Turquoise water · Sunrise views · House-reef snorkeling" },
        transferNote: { th: "เรือรีสอร์ตหรือหางยาวส่งถึงหน้าหาดโดยตรง", en: "Direct resort boat or longtail beachfront landing" },
      },
      {
        id: "sunset",
        name: { th: "หาดซันเซ็ต", en: "Sunset Beach" },
        vibe: { th: "เงียบสงบ · อ่าวธรรมชาติ · จุดชมพระอาทิตย์ตก", en: "Quiet cove · Natural palms · Best sunset views" },
        transferNote: { th: "จุดชมพระอาทิตย์ตกและขึ้นเรือหางยาวเหมาลำ", en: "Prime sunset cove & longtail charter stop" },
      },
      {
        id: "walking-street",
        name: { th: "ถนนคนเดิน", en: "Walking Street" },
        vibe: { th: "ใจกลางเกาะ · ศูนย์ดำน้ำ PADI · ร้านอาหารและคาเฟ่", en: "Island center · PADI dive shops · Dining & cafes" },
        transferNote: { th: "เดินเชื่อมระหว่างหาดพัทยาและหาดซันไรส์ได้ใน 5–10 นาที", en: "5–10 min walk linking Pattaya & Sunrise beaches" },
      },
    ],
    seaCoords: { latitude: 6.48, longitude: 99.3 },
  },
  {
    id: "chang",
    island: { th: "เกาะช้าง", en: "Koh Chang" },
    province: { th: "ตราด", en: "Trat" },
    region: "east",
    status: "info",
    airports: [{ code: "TDX", name: { th: "ตราด", en: "Trat" } }],
    pier: { th: "ท่าเรืออ่าวธรรมชาติ / เซ็นเตอร์พอยท์ (ตราด)", en: "Ao Thammachat / Centerpoint ferry pier (Trat)" },
    summary: {
      th: "เกาะใหญ่ฝั่งตะวันออก ครบทั้งหาดทรายขาว คลองพร้าว ไก่แบ้ ดำน้ำหมู่เกาะรังและป่าเขาน้ำตก",
      en: "Eastern Thailand's flagship island — from White Sand and Klong Prao to Kai Bae, waterfalls and Koh Rang reefs.",
    },
    zones: [
      {
        id: "white-sand",
        name: { th: "หาดทรายขาว", en: "White Sand Beach" },
        vibe: { th: "หาดยอดนิยมใกล้ท่าเรือ · คาเฟ่ ร้านอาหาร บีชคลับครบ", en: "Flagship beach near ferry · Dining & beach clubs" },
      },
      {
        id: "klong-prao",
        name: { th: "หาดคลองพร้าว", en: "Klong Prao Beach" },
        vibe: { th: "หาดยาวกว้างเงียบสงบ · รีสอร์ตติดหาดและปากคลอง", en: "Wide tranquil sands · Beachfront & lagoon resorts" },
      },
      {
        id: "kai-bae",
        name: { th: "หาดไก่แบ้", en: "Kai Bae Beach" },
        vibe: {
          th: "บรรยากาศชิล · พายคายัคเกาะมันใน · ใกล้ท่าเรือไปเกาะหมาก/กูด",
          en: "Laid-back vibe · Koh Man Nai kayak · Near island-hop pier",
        },
      },
      {
        id: "lonely-beach",
        name: { th: "หาดท่าน้ำ (โลนลี่บีช)", en: "Lonely Beach" },
        vibe: { th: "สายชิล · อ่าวธรรมชาติ · บาร์ริมหาดและวิวพระอาทิตย์ตก", en: "Bohemian cove · Sunset bars & young traveler energy" },
      },
    ],
    seaCoords: { latitude: 12.05, longitude: 102.31 },
  },
  {
    id: "phangan",
    island: { th: "เกาะพะงัน", en: "Koh Phangan" },
    province: { th: "สุราษฎร์ธานี", en: "Surat Thani" },
    region: "gulf",
    wave: 2,
    status: "soon",
    airports: [
      { code: "USM", name: { th: "สมุย", en: "Samui" } },
      { code: "URT", name: { th: "สุราษฎร์ธานี", en: "Surat Thani" } },
    ],
    pier: { th: "เรือจากสมุย หรือท่าเรือดอนสัก", en: "Boat from Samui, or Don Sak pier" },
    summary: {
      th: "อ่าวไทย หาดเงียบฝั่งเหนือ สายพักผ่อน โยคะ และทำงานริมทะเล",
      en: "Gulf of Thailand: quiet northern bays, wellness and long stays.",
    },
    zones: [
      {
        id: "thong-sala",
        name: { th: "ท้องศาลา", en: "Thong Sala" },
        vibe: { th: "ท่าเรือหลัก · ตลาดกลางคืน · จุดต่อรถทั่วเกาะ", en: "Main ferry hub · Night market · Central transport" },
      },
      {
        id: "srithanu",
        name: { th: "ศรีธนู", en: "Srithanu" },
        vibe: { th: "สายเวลเนส โยคะ คาเฟ่สุขภาพ และอ่าวสงบฝั่งตะวันตก", en: "Wellness, yoga, healthy cafes & calm west coast bays" },
      },
      {
        id: "thong-nai-pan",
        name: { th: "ท้องนายปาน", en: "Thong Nai Pan" },
        vibe: { th: "อ่าวคู่สุดหรูฝั่งตะวันออกเฉียงเหนือ น้ำใสเงียบสงบ", en: "Upscale twin bays in the northeast with calm clear water" },
      },
      {
        id: "haad-rin",
        name: { th: "หาดริ้น", en: "Haad Rin" },
        vibe: { th: "หาดทรายขาวโค้งสวย · แหล่งปาร์ตี้และบีชบาร์ชื่อดัง", en: "Crescent white sand · Famous beachfront nightlife" },
      },
    ],
    seaCoords: { latitude: 9.68, longitude: 100.0 },
  },
  {
    id: "tao",
    island: { th: "เกาะเต่า", en: "Koh Tao" },
    province: { th: "สุราษฎร์ธานี", en: "Surat Thani" },
    region: "gulf",
    wave: 2,
    status: "soon",
    airports: [
      { code: "CJM", name: { th: "ชุมพร", en: "Chumphon" } },
      { code: "USM", name: { th: "สมุย", en: "Samui" } },
    ],
    pier: { th: "ท่าเรือชุมพร หรือเรือจากสมุย", en: "Chumphon pier, or boat from Samui" },
    summary: {
      th: "ศูนย์กลางเรียนดำน้ำของไทย อ่าวเล็กๆ น้ำใส",
      en: "Thailand's dive-school island, with small clear bays.",
    },
    zones: [
      {
        id: "sairee",
        name: { th: "หาดทรายรี", en: "Sairee Beach" },
        vibe: { th: "หาดยาวที่สุด · ศูนย์ดำน้ำ ร้านอาหาร และพระอาทิตย์ตก", en: "Longest beach · Dive schools, dining & sunsets" },
      },
      {
        id: "mae-haad",
        name: { th: "อ่าวแม่หาด", en: "Mae Haad" },
        vibe: { th: "ท่าเรือหลักของเกาะ · เดินทางสะดวก ใกล้ร้านดำน้ำ", en: "Main ferry pier · Convenient base & dive shops" },
      },
      {
        id: "chalok",
        name: { th: "อ่าวโฉลกบ้านเก่า", en: "Chalok Baan Kao" },
        vibe: { th: "อ่าวสงบทางใต้ · ใกล้อ่าวฉลามและจุดชมวิวจอห์นสุวรรณ", en: "Relaxed southern bay · Near Shark Bay & viewpoints" },
      },
    ],
    seaCoords: { latitude: 10.08, longitude: 99.88 },
  },
  {
    id: "kood",
    island: { th: "เกาะกูด", en: "Koh Kood" },
    province: { th: "ตราด", en: "Trat" },
    region: "east",
    wave: 2,
    status: "soon",
    airports: [{ code: "TDX", name: { th: "ตราด", en: "Trat" } }],
    pier: { th: "ท่าเรือฝั่งตราด (แหลมศอก)", en: "Trat mainland pier (Laem Sok)" },
    summary: {
      th: "เกาะเงียบ น้ำตก หาดยาว รีสอร์ตบูติก",
      en: "Quiet island of waterfalls, long beaches and boutique resorts.",
    },
    zones: [
      {
        id: "klong-chao",
        name: { th: "หาดคลองเจ้า", en: "Klong Chao" },
        vibe: { th: "หาดทรายขาวน้ำใส · พายคายัคเข้าคลองไปน้ำตกคลองเจ้า", en: "Crystal white sand · Kayak up the river to waterfalls" },
      },
      {
        id: "ao-tapao",
        name: { th: "หาดอ่าวตะเภา", en: "Ao Tapao" },
        vibe: { th: "หาดโค้งยาวเงียบสงบ · ใกล้สะพานไม้และรีสอร์ตบูติก", en: "Long peaceful crescent · Iconic piers & boutique stays" },
      },
      {
        id: "bang-bao",
        name: { th: "อ่าวบางเบ้า", en: "Bang Bao Bay" },
        vibe: { th: "อ่าวโค้งน้ำนิ่งสีมรกต · สะพานไม้ยื่นลงทะเล", en: "Sheltered emerald bay · Wooden jetties & snorkeling" },
      },
    ],
    seaCoords: { latitude: 11.62, longitude: 102.5 },
  },
  {
    id: "mak",
    island: { th: "เกาะหมาก", en: "Koh Mak" },
    province: { th: "ตราด", en: "Trat" },
    region: "east",
    wave: 2,
    status: "soon",
    airports: [{ code: "TDX", name: { th: "ตราด", en: "Trat" } }],
    pier: { th: "ท่าเรือฝั่งตราด (แหลมศอก)", en: "Trat mainland pier (Laem Sok)" },
    summary: {
      th: "เกาะเล็ก ไม่วุ่นวาย เหมาะกับครอบครัว ปั่นจักรยานรอบเกาะได้",
      en: "Small, calm and family-friendly — cycle around the island.",
    },
    zones: [
      {
        id: "ao-suan-yai",
        name: { th: "อ่าวสวนใหญ่", en: "Ao Suan Yai" },
        vibe: { th: "หาดยาวหันหน้าเกาะขาม · น้ำตื้นใสเหมาะกับครอบครัว", en: "Long beach facing Koh Kham · Shallow clear water" },
      },
      {
        id: "ao-kao",
        name: { th: "อ่าวขาว", en: "Ao Kao" },
        vibe: { th: "หาดเงียบฝั่งใต้ · สะพานสู่ฝันและร้านอาหารริมทะเล", en: "Quiet southern beach · Sunset pier & seaside dining" },
      },
    ],
    seaCoords: { latitude: 11.8, longitude: 102.45 },
  },
  {
    id: "phiphi",
    island: { th: "เกาะพีพี", en: "Koh Phi Phi" },
    province: { th: "กระบี่", en: "Krabi" },
    region: "andaman",
    wave: 2,
    status: "soon",
    airports: [
      { code: "KBV", name: { th: "กระบี่", en: "Krabi" } },
      { code: "HKT", name: { th: "ภูเก็ต", en: "Phuket" } },
    ],
    pier: { th: "ท่าเรือคลองจิหลาด (กระบี่) หรือรัษฎา (ภูเก็ต)", en: "Klong Jilad (Krabi) or Rassada (Phuket) pier" },
    summary: {
      th: "อ่าวหน้าผาหินปูน ทะเลสีเขียวมรกต ดำน้ำตื้นรอบเกาะ",
      en: "Limestone cliffs, emerald bays and snorkelling all around.",
    },
    zones: [
      {
        id: "tonsai",
        name: { th: "อ่าวต้นไทร", en: "Tonsai Bay" },
        vibe: { th: "ท่าเรือหลักและย่านร้านค้า · ต่อเรือหางยาวไปอ่าวมาหยา", en: "Main pier & village · Longtail hub to Maya Bay" },
      },
      {
        id: "long-beach",
        name: { th: "หาดยาว (ลองบีช)", en: "Long Beach" },
        vibe: { th: "ทรายขาวละเอียด วิวพีพีเลเต็มตา · ดำน้ำตื้นจุด Shark Point", en: "Powdery white sand · Direct Phi Phi Leh views & reef" },
      },
      {
        id: "laem-tong",
        name: { th: "หาดแหลมตง", en: "Laem Tong" },
        vibe: { th: "โซนลักชัวรีเงียบสงบทางเหนือ · เข้าถึงด้วยเรือเท่านั้น", en: "Secluded northern luxury stretch · Boat access only" },
      },
    ],
    seaCoords: { latitude: 7.7, longitude: 98.78 },
  },
  {
    id: "yaonoi",
    island: { th: "เกาะยาวน้อย", en: "Koh Yao Noi" },
    province: { th: "พังงา", en: "Phang Nga" },
    region: "andaman",
    wave: 2,
    status: "soon",
    airports: [
      { code: "HKT", name: { th: "ภูเก็ต", en: "Phuket" } },
      { code: "KBV", name: { th: "กระบี่", en: "Krabi" } },
    ],
    pier: { th: "ท่าเรือบางโรง (ภูเก็ต) หรือท่าเลน (กระบี่)", en: "Bang Rong (Phuket) or Tha Len (Krabi) pier" },
    summary: {
      th: "วิถีชุมชน ทุ่งนา วิวอ่าวพังงา รีสอร์ตเงียบสงบ",
      en: "Village life, rice fields and Phang Nga Bay views, with quiet resorts.",
    },
    zones: [
      {
        id: "pasai",
        name: { th: "หาดป่าทราย", en: "Pasai Beach" },
        vibe: { th: "หาดทรายฝั่งตะวันออก · วิวหินปูนอ่าวพังงาและคาเฟ่ชิล", en: "East-coast beach · Phang Nga karst views & cafes" },
      },
      {
        id: "klong-jark",
        name: { th: "หาดคลองจาก", en: "Klong Jark" },
        vibe: { th: "โซนบูติกรีสอร์ตและวิลล่าสงบ · ใกล้จุดออกเรือเกาะห้อง", en: "Boutique villas & quiet sands · Near Koh Hong trips" },
      },
      {
        id: "tha-khao",
        name: { th: "อ่าวท่าเขา", en: "Tha Khao Bay" },
        vibe: { th: "มุมสงบสุดเอ็กซ์คลูซีฟทางเหนือ · วิวทะเลอ่าวพังงา 180°", en: "Secluded northern hideaway · 180° Phang Nga Bay views" },
      },
    ],
    seaCoords: { latitude: 8.1, longitude: 98.65 },
  },
];

export function isRouteId(v: unknown): v is RouteId {
  return typeof v === "string" && ROUTES.some((r) => r.id === v);
}

export function routeById(id: string): IslandRoute | undefined {
  return ROUTES.find((r) => r.id === id);
}

export function zoneById(routeId: string, zoneId: string): IslandZone | undefined {
  return routeById(routeId)?.zones.find((z) => z.id === zoneId);
}

/** `?route=` from a request: missing → the default (Koh Lipe); unknown → null. */
export function parseRoute(raw: string | null | undefined): IslandRoute | null {
  if (raw == null || raw === "") return routeById(DEFAULT_ROUTE)!;
  return routeById(raw) ?? null;
}
