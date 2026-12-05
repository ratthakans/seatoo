/**
 * Island routes (plan v9, I-1): one system, many routes. Each island is data, not a separate product.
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

export type RouteId = "lipe" | "phangan" | "tao" | "kood" | "mak" | "phiphi" | "yaonoi";
export type Region = "andaman" | "gulf" | "east";
export type RouteStatus = "live" | "soon";

export interface IslandRoute {
  id: RouteId;
  island: LText;
  province: LText;
  region: Region;
  /** Launch wave (plan v9 §2). */
  wave: 1 | 2;
  status: RouteStatus;
  /** Airport(s) guests usually fly into (IATA). */
  airports: { code: string; name: LText }[];
  /** Usual mainland pier / way across. */
  pier: LText;
  summary: LText;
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
    seaCoords: { latitude: 6.48, longitude: 99.3 },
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
    seaCoords: { latitude: 8.1, longitude: 98.65 },
  },
];

export function isRouteId(v: unknown): v is RouteId {
  return typeof v === "string" && ROUTES.some((r) => r.id === v);
}

export function routeById(id: string): IslandRoute | undefined {
  return ROUTES.find((r) => r.id === id);
}

/** `?route=` from a request: missing → the default (Koh Lipe); unknown → null. */
export function parseRoute(raw: string | null | undefined): IslandRoute | null {
  if (raw == null || raw === "") return routeById(DEFAULT_ROUTE)!;
  return routeById(raw) ?? null;
}
