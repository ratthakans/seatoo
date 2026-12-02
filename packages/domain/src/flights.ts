import { LText } from "./types";

export type GatewayAirportCode = "HDY" | "HKT" | "USM" | "URT" | "TST" | "KBV";

export interface GatewayAirport {
  code: GatewayAirportCode;
  name: LText;
  islands: LText;
  pier: LText;
  transferNote: LText;
  liveBooking: boolean;
}

export const GATEWAY_AIRPORTS: GatewayAirport[] = [
  {
    code: "HDY",
    name: { th: "หาดใหญ่", en: "Hat Yai" },
    islands: { th: "เกาะหลีเป๊ะ", en: "Koh Lipe" },
    pier: { th: "ท่าเรือปากบารา", en: "Pak Bara Pier" },
    transferNote: { th: "Hong Move 100% EV · 1 ชม. 45 นาที", en: "Hong Move 100% EV · 1h 45m" },
    liveBooking: true,
  },
  {
    code: "HKT",
    name: { th: "ภูเก็ต", en: "Phuket" },
    islands: { th: "เกาะพีพี · สิมิลัน · ราชา", en: "Phi Phi · Similan · Racha" },
    pier: { th: "ท่าเรือรัษฎา / อ่าวปอ", en: "Rassada / Ao Por Pier" },
    transferNote: { th: "รถรับส่งสนามบิน · 50 นาที", en: "Airport transfer · 50m" },
    liveBooking: false,
  },
  {
    code: "USM",
    name: { th: "สมุย", en: "Koh Samui" },
    islands: { th: "สมุย · พะงัน · เกาะเต่า", en: "Samui · Phangan · Koh Tao" },
    pier: { th: "ท่าเรือบางรักษ์ / หน้าพระลาน", en: "Bangrak / Pralarn Pier" },
    transferNote: { th: "รถรับส่งถึงท่าเรือ · 15 นาที", en: "Pier shuttle · 15m" },
    liveBooking: false,
  },
  {
    code: "URT",
    name: { th: "สุราษฎร์ธานี", en: "Surat Thani" },
    islands: { th: "สมุย · พะงัน · เกาะเต่า", en: "Samui · Phangan · Koh Tao" },
    pier: { th: "ท่าเรือดอนสัก", en: "Donsak Pier" },
    transferNote: { th: "รถตู้ VIP · 1 ชม. 30 นาที", en: "VIP Van · 1h 30m" },
    liveBooking: false,
  },
  {
    code: "TST",
    name: { th: "ตรัง", en: "Trang" },
    islands: { th: "เกาะกระดาน · เกาะมุก · เกาะไหง · หลีเป๊ะ", en: "Koh Kradan · Muk · Ngai · Lipe" },
    pier: { th: "ท่าเรือปากเมง / หาดยาว", en: "Pak Meng / Hat Yao Pier" },
    transferNote: { th: "รถรับส่ง · 45 นาที", en: "Airport transfer · 45m" },
    liveBooking: false,
  },
  {
    code: "KBV",
    name: { th: "กระบี่", en: "Krabi" },
    islands: { th: "เกาะพีพี · เกาะลันตา · ไร่เลย์", en: "Phi Phi · Koh Lanta · Railay" },
    pier: { th: "ท่าเรือคลองจิหลาด / หัวหิน", en: "Klong Jilad / Hua Hin Pier" },
    transferNote: { th: "รถรับส่ง · 30–60 นาที", en: "Airport transfer · 30–60m" },
    liveBooking: false,
  },
];

export interface LiveFlightItem {
  number: string;
  airline: string;
  airlineIata: string;
  direction: "arrival" | "departure";
  counterpartIata: string;
  counterpartCity: string;
  scheduledTime: string; // HH:mm
  revisedTime: string; // HH:mm
  scheduledDate: string; // YYYY-MM-DD
  delayedMinutes: number;
  status: string;
  gate?: string;
  terminal?: string;
  aircraft?: string;
  isLive: boolean;
}

export interface AirportScheduleResponse {
  airport: GatewayAirport;
  source: "aerodatabox-live" | "fallback";
  fetchedAt: string;
  arrivals: LiveFlightItem[];
  departures: LiveFlightItem[];
}
