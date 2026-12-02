import { LText, VanTier } from "./types";
import { toMin, toTime } from "./engine";

export type TideLevel = "high" | "mid" | "low" | "spring_low";
export type TideTrend = "rising" | "falling";
export type TargetBeach = "pattaya" | "sunrise" | "sunset";
export type RouteHubId = "hdy-lipe" | "hkt-phiphi" | "usm-tao" | "urt-samui" | "tst-kradan" | "kbv-lanta";

export interface RouteHubConfig {
  id: RouteHubId;
  airportCode: string;
  airportName: LText;
  pierName: LText;
  islandName: LText;
  distanceKm: number;
  privateTaxiMin: number;
  sharedVanMin: number;
  taxiOperator: string;
  pierFastTrackMin: number;
  pierStandardMin: number;
  boatCrossingMin: number;
  longtailMin: number;
  boatSlotsOutbound: string[];
  boatSlotsReturn: string[];
  tidePhaseOffsetHours: number; // regional harmonic offset
  liveBooking: boolean;
}

export const ROUTE_HUBS: RouteHubConfig[] = [
  {
    id: "hdy-lipe",
    airportCode: "HDY",
    airportName: { th: "สนามบินหาดใหญ่ (HDY)", en: "Hat Yai Airport (HDY)" },
    pierName: { th: "ท่าเรือปากบารา", en: "Pak Bara Pier" },
    islandName: { th: "เกาะหลีเป๊ะ", en: "Koh Lipe" },
    distanceKm: 118,
    privateTaxiMin: 105,
    sharedVanMin: 120,
    taxiOperator: "Hong Move 100% EV",
    pierFastTrackMin: 20,
    pierStandardMin: 45,
    boatCrossingMin: 90,
    longtailMin: 20,
    boatSlotsOutbound: ["09:30", "11:30", "13:30", "15:30"],
    boatSlotsReturn: ["09:30", "11:30", "13:30"],
    tidePhaseOffsetHours: 0,
    liveBooking: true,
  },
  {
    id: "hkt-phiphi",
    airportCode: "HKT",
    airportName: { th: "สนามบินภูเก็ต (HKT)", en: "Phuket Airport (HKT)" },
    pierName: { th: "ท่าเรือรัษฎา", en: "Rassada Pier" },
    islandName: { th: "เกาะพีพี", en: "Koh Phi Phi" },
    distanceKm: 34,
    privateTaxiMin: 50,
    sharedVanMin: 65,
    taxiOperator: "Seatoo Airport Taxi",
    pierFastTrackMin: 20,
    pierStandardMin: 40,
    boatCrossingMin: 60,
    longtailMin: 10,
    boatSlotsOutbound: ["08:30", "11:00", "13:30", "15:00"],
    boatSlotsReturn: ["09:00", "11:00", "14:30"],
    tidePhaseOffsetHours: -0.4,
    liveBooking: false,
  },
  {
    id: "usm-tao",
    airportCode: "USM",
    airportName: { th: "สนามบินสมุย (USM)", en: "Koh Samui Airport (USM)" },
    pierName: { th: "ท่าเรือพระลาน / บางรักษ์", en: "Pralarn / Bangrak Pier" },
    islandName: { th: "เกาะเต่า", en: "Koh Tao" },
    distanceKm: 8,
    privateTaxiMin: 15,
    sharedVanMin: 25,
    taxiOperator: "Samui Airport Shuttle",
    pierFastTrackMin: 20,
    pierStandardMin: 35,
    boatCrossingMin: 105,
    longtailMin: 0,
    boatSlotsOutbound: ["08:00", "12:30", "13:30"],
    boatSlotsReturn: ["09:30", "15:00"],
    tidePhaseOffsetHours: 3.1,
    liveBooking: false,
  },
  {
    id: "urt-samui",
    airportCode: "URT",
    airportName: { th: "สนามบินสุราษฎร์ธานี (URT)", en: "Surat Thani Airport (URT)" },
    pierName: { th: "ท่าเรือดอนสัก", en: "Donsak Pier" },
    islandName: { th: "เกาะสมุย", en: "Koh Samui" },
    distanceKm: 92,
    privateTaxiMin: 85,
    sharedVanMin: 100,
    taxiOperator: "Surat VIP Transfer",
    pierFastTrackMin: 20,
    pierStandardMin: 40,
    boatCrossingMin: 90,
    longtailMin: 0,
    boatSlotsOutbound: ["10:00", "12:00", "14:00", "16:00"],
    boatSlotsReturn: ["08:00", "10:00", "12:00", "14:00"],
    tidePhaseOffsetHours: 3.5,
    liveBooking: false,
  },
  {
    id: "tst-kradan",
    airportCode: "TST",
    airportName: { th: "สนามบินตรัง (TST)", en: "Trang Airport (TST)" },
    pierName: { th: "ท่าเรือปากเมง", en: "Pak Meng Pier" },
    islandName: { th: "เกาะกระดาน", en: "Koh Kradan" },
    distanceKm: 42,
    privateTaxiMin: 45,
    sharedVanMin: 60,
    taxiOperator: "Trang Island Transfer",
    pierFastTrackMin: 15,
    pierStandardMin: 30,
    boatCrossingMin: 45,
    longtailMin: 10,
    boatSlotsOutbound: ["09:30", "11:30", "14:00"],
    boatSlotsReturn: ["09:00", "12:00"],
    tidePhaseOffsetHours: -0.2,
    liveBooking: false,
  },
  {
    id: "kbv-lanta",
    airportCode: "KBV",
    airportName: { th: "สนามบินกระบี่ (KBV)", en: "Krabi Airport (KBV)" },
    pierName: { th: "ท่าเรือคลองจิหลาด / หัวหิน", en: "Klong Jilad / Hua Hin Pier" },
    islandName: { th: "เกาะลันตา", en: "Koh Lanta" },
    distanceKm: 75,
    privateTaxiMin: 90,
    sharedVanMin: 110,
    taxiOperator: "Krabi Island Transfer",
    pierFastTrackMin: 15,
    pierStandardMin: 30,
    boatCrossingMin: 45,
    longtailMin: 0,
    boatSlotsOutbound: ["10:30", "13:30", "15:30"],
    boatSlotsReturn: ["08:30", "11:30", "13:30"],
    tidePhaseOffsetHours: -0.3,
    liveBooking: false,
  },
];

// Astronomical constants for Andaman Sea semi-diurnal M2 + S2 harmonic tide model
const SYNODIC_MONTH_DAYS = 29.530588;
const NEW_MOON_EPOCH_MS = Date.UTC(2026, 0, 18, 19, 52, 0); // Known new moon
const M2_PERIOD_H = 12.4206; // Principal lunar semi-diurnal constituent
const S2_PERIOD_H = 12.0; // Principal solar semi-diurnal constituent
const K1_PERIOD_H = 23.9345; // Diurnal inequality

export interface TidePoint {
  hour: number;
  time: string;
  height: number; // meters above LAT
  level: TideLevel;
  trend: TideTrend;
}

export interface TideExtreme {
  type: "high" | "low";
  time: string;
  height: number;
}

export interface DailyTideProfile {
  date: string;
  hubId: RouteHubId;
  lunarAgeDays: number;
  tideCycle: "spring" | "neap" | "normal";
  lunarLabel: LText;
  hourly: TidePoint[];
  extremes: TideExtreme[];
}

function rawHeightMeters(utcHoursSinceEpoch: number, phaseOffsetHours: number): number {
  const t = utcHoursSinceEpoch + phaseOffsetHours;
  const meanLevel = 1.75;
  const m2 = 0.88 * Math.cos((2 * Math.PI * t) / M2_PERIOD_H - 0.65);
  const s2 = 0.34 * Math.cos((2 * Math.PI * t) / S2_PERIOD_H - 1.1);
  const k1 = 0.16 * Math.cos((2 * Math.PI * t) / K1_PERIOD_H - 0.4);
  const h = meanLevel + m2 + s2 + k1;
  return Math.max(0.25, Math.min(3.25, Number(h.toFixed(2))));
}

export function classifyTide(height: number): TideLevel {
  if (height >= 2.0) return "high";
  if (height >= 1.2) return "mid";
  if (height >= 0.8) return "low";
  return "spring_low";
}

export function getTideAt(dateStr: string, timeStr: string, hubId: RouteHubId = "hdy-lipe"): TidePoint {
  const hub = ROUTE_HUBS.find((h) => h.id === hubId) ?? ROUTE_HUBS[0];
  const mins = toMin(timeStr);
  // Asia/Bangkok is UTC+7
  const baseMs = Date.parse(`${dateStr}T00:00:00+07:00`);
  const targetMs = (Number.isFinite(baseMs) ? baseMs : Date.now()) + mins * 60_000;
  const hoursSinceEpoch = (targetMs - NEW_MOON_EPOCH_MS) / 3_600_000;

  const height = rawHeightMeters(hoursSinceEpoch, hub.tidePhaseOffsetHours);
  const nextHeight = rawHeightMeters(hoursSinceEpoch + 0.25, hub.tidePhaseOffsetHours);
  return {
    hour: Math.floor(mins / 60),
    time: timeStr,
    height,
    level: classifyTide(height),
    trend: nextHeight >= height ? "rising" : "falling",
  };
}

export function getDailyTideProfile(dateStr: string, hubId: RouteHubId = "hdy-lipe"): DailyTideProfile {
  const hub = ROUTE_HUBS.find((h) => h.id === hubId) ?? ROUTE_HUBS[0];
  const baseMs = Date.parse(`${dateStr}T00:00:00+07:00`);
  const safeBase = Number.isFinite(baseMs) ? baseMs : Date.now();

  const daysSinceNew = (safeBase - NEW_MOON_EPOCH_MS) / 86_400_000;
  const lunarAgeDays = ((daysSinceNew % SYNODIC_MONTH_DAYS) + SYNODIC_MONTH_DAYS) % SYNODIC_MONTH_DAYS;

  let tideCycle: "spring" | "neap" | "normal" = "normal";
  if (lunarAgeDays <= 2.5 || lunarAgeDays >= 27 || (lunarAgeDays >= 12.5 && lunarAgeDays <= 17)) {
    tideCycle = "spring";
  } else if ((lunarAgeDays >= 5.5 && lunarAgeDays <= 9.5) || (lunarAgeDays >= 20 && lunarAgeDays <= 24)) {
    tideCycle = "neap";
  }

  const waxing = lunarAgeDays < 14.76;
  const lunarDay = Math.max(1, Math.min(15, Math.round(waxing ? lunarAgeDays + 1 : lunarAgeDays - 14.76 + 1)));
  const lunarLabel: LText =
    tideCycle === "spring"
      ? {
          th: `${waxing ? "ขึ้น" : "แรม"} ${lunarDay} ค่ำ · น้ำเกิด (น้ำขึ้น-ลงต่างกันมาก)`,
          en: `${waxing ? "Waxing" : "Waning"} Day ${lunarDay} · Spring Tide (large swing)`,
        }
      : tideCycle === "neap"
        ? {
            th: `${waxing ? "ขึ้น" : "แรม"} ${lunarDay} ค่ำ · น้ำตาย (ระดับน้ำนิ่งขึ้นลงน้อย)`,
            en: `${waxing ? "Waxing" : "Waning"} Day ${lunarDay} · Neap Tide (gentle swing)`,
          }
        : {
            th: `${waxing ? "ขึ้น" : "แรม"} ${lunarDay} ค่ำ · น้ำปกติ`,
            en: `${waxing ? "Waxing" : "Waning"} Day ${lunarDay} · Moderate Tide`,
          };

  const hourly: TidePoint[] = [];
  for (let h = 0; h <= 24; h++) {
    const tStr = `${String(h).padStart(2, "0")}:00`;
    const hoursSinceEpoch = (safeBase + h * 3_600_000 - NEW_MOON_EPOCH_MS) / 3_600_000;
    const height = rawHeightMeters(hoursSinceEpoch, hub.tidePhaseOffsetHours);
    const nextHeight = rawHeightMeters(hoursSinceEpoch + 0.25, hub.tidePhaseOffsetHours);
    hourly.push({
      hour: h,
      time: tStr,
      height,
      level: classifyTide(height),
      trend: nextHeight >= height ? "rising" : "falling",
    });
  }

  // Sample every 15 minutes to find exact high & low tide extremes
  const extremes: TideExtreme[] = [];
  const samples: { min: number; h: number }[] = [];
  for (let m = 0; m <= 1440; m += 15) {
    const hrs = (safeBase + m * 60_000 - NEW_MOON_EPOCH_MS) / 3_600_000;
    samples.push({ min: m, h: rawHeightMeters(hrs, hub.tidePhaseOffsetHours) });
  }
  for (let i = 1; i < samples.length - 1; i++) {
    const prev = samples[i - 1].h;
    const cur = samples[i].h;
    const next = samples[i + 1].h;
    if (cur >= prev && cur > next) {
      extremes.push({ type: "high", time: toTime(samples[i].min), height: cur });
    } else if (cur <= prev && cur < next) {
      extremes.push({ type: "low", time: toTime(samples[i].min), height: cur });
    }
  }

  return { date: dateStr, hubId, lunarAgeDays, tideCycle, lunarLabel, hourly, extremes };
}

export function getBeachLandingAdvisory(
  tide: TidePoint,
  beach: TargetBeach = "pattaya",
): { extraMin: number; tone: "success" | "warning" | "danger"; title: LText; detail: LText } {
  if (tide.level === "high") {
    return {
      extraMin: 0,
      tone: "success",
      title: {
        th: `น้ำขึ้นสูง (${tide.height.toFixed(1)} ม.) · เทียบหน้าหาดได้ทันที`,
        en: `High tide (${tide.height.toFixed(1)}m) · Direct beachfront landing`,
      },
      detail: {
        th: "เรือหางยาวเข้าจอดชิดหาดทรายหน้ารีสอร์ทได้สบาย ไม่ต้องลุยน้ำลึก",
        en: "Longtail boats pull right onto the resort sand — easy dry-bag step off.",
      },
    };
  }
  if (tide.level === "mid") {
    return {
      extraMin: 0,
      tone: "success",
      title: {
        th: `น้ำปานกลาง (${tide.height.toFixed(1)} ม.) · ขึ้นหาดสะดวก`,
        en: `Mid tide (${tide.height.toFixed(1)}m) · Smooth beach transfer`,
      },
      detail: {
        th: "เรือหางยาวเทียบหาดได้ปกติ น้ำลึกประมาณข้อเท้า แนะนำสวมรองเท้าแตะ",
        en: "Normal beachfront landing with ankle-deep water. Sandals recommended.",
      },
    };
  }
  if (beach === "sunrise") {
    return {
      extraMin: 15,
      tone: "warning",
      title: {
        th: `น้ำลงตื้น (${tide.height.toFixed(1)} ม.) · แนวปะการังหาดซันไรส์โผล่`,
        en: `Low tide (${tide.height.toFixed(1)}m) · Sunrise Beach reef shelf exposed`,
      },
      detail: {
        th: "ช่วงน้ำลงเรือไม่สามารถเทียบหน้าหาดซันไรส์ได้ตรงๆ ระบบจะส่งลงหาดพัทยาแล้วต่อรถพ่วงข้างไปรีสอร์ท (+15 นาที) ฟรี",
        en: "Reef flat prevents direct Sunrise Beach landing. Drop-off shifts to Pattaya Beach + free island taxi to resort (+15 min).",
      },
    };
  }
  return {
    extraMin: 10,
    tone: tide.level === "spring_low" ? "danger" : "warning",
    title: {
      th: `${tide.level === "spring_low" ? "น้ำลงต่ำสุด" : "น้ำลง"} (${tide.height.toFixed(1)} ม.) · เผื่อเวลาเดินเรือ +10 นาที`,
      en: `${tide.level === "spring_low" ? "Spring low tide" : "Low tide"} (${tide.height.toFixed(1)}m) · +10 min shallow buffer`,
    },
    detail: {
      th: "น้ำบริเวณแนวชายฝั่งตื้น เรือสปีดโบ๊ท/หางยาวต้องชะลอความเร็วและจอดห่างฝั่งเล็กน้อย แนะนำสวมกางเกงขาสั้นและรองเท้าแตะ",
      en: "Shallow coastal water — boats slow down near the pontoon/beach. Wear shorts & sandals.",
    },
  };
}

export interface JourneyLegBreakdown {
  id: string;
  label: LText;
  startTime: string;
  endTime: string;
  durationMin: number;
  detail: LText;
  note?: LText;
  kind: "airport" | "taxi" | "pier" | "boat" | "longtail";
}

export interface JourneyCalculation {
  direction: "outbound" | "return";
  hub: RouteHubConfig;
  verdict: "safe" | "tight" | "risk";
  verdictLabel: LText;
  recommendedBoat: string;
  totalDurationMin: number;
  pierBufferMin: number;
  trafficExtraMin: number;
  tideAtPier: TidePoint;
  tideAtBeach: TidePoint;
  beachAdvisory: ReturnType<typeof getBeachLandingAdvisory>;
  legs: JourneyLegBreakdown[];
}

export function calculateJourneyPlan(params: {
  hubId: RouteHubId;
  date: string;
  direction: "outbound" | "return";
  flightTime: string; // arrival time (outbound) or departure time (return)
  vanTier: VanTier;
  beach: TargetBeach;
  isInternationalFlight?: boolean;
  seaModerate?: boolean;
}): JourneyCalculation {
  const hub = ROUTE_HUBS.find((h) => h.id === params.hubId) ?? ROUTE_HUBS[0];
  const isPrivateTaxi = params.vanTier !== "join";
  const baseDriveMin = isPrivateTaxi ? hub.privateTaxiMin : hub.sharedVanMin;
  const flightMin = toMin(params.flightTime);

  if (params.direction === "outbound") {
    const baggageMin = params.isInternationalFlight ? 40 : 25;
    const taxiDepartMin = flightMin + baggageMin;
    // Rush hour check in Hat Yai / Phuket / Krabi
    const isPeakTraffic = (taxiDepartMin >= 450 && taxiDepartMin <= 540) || (taxiDepartMin >= 990 && taxiDepartMin <= 1110);
    const trafficExtraMin = isPeakTraffic ? 15 : 0;
    const driveMin = baseDriveMin + trafficExtraMin;
    const pierArriveMin = taxiDepartMin + driveMin;

    // Pick earliest reachable boat with >= 20 min Fast-Track buffer
    const chosenBoat =
      hub.boatSlotsOutbound.find((s) => toMin(s) >= pierArriveMin + hub.pierFastTrackMin) ??
      hub.boatSlotsOutbound[hub.boatSlotsOutbound.length - 1];
    const boatDepartMin = toMin(chosenBoat);
    const pierBufferMin = boatDepartMin - pierArriveMin;

    const tideAtPier = getTideAt(params.date, chosenBoat, hub.id);
    const pierChannelExtra = tideAtPier.level === "spring_low" ? 10 : 0;
    const seaExtra = params.seaModerate ? 15 : 0;
    const crossingMin = hub.boatCrossingMin + pierChannelExtra + seaExtra;
    const pontoonArriveMin = boatDepartMin + crossingMin;

    const tideAtBeach = getTideAt(params.date, toTime(pontoonArriveMin), hub.id);
    const beachAdvisory = getBeachLandingAdvisory(tideAtBeach, params.beach);
    const longtailMin = hub.longtailMin > 0 ? hub.longtailMin + beachAdvisory.extraMin : 0;
    const beachArriveMin = pontoonArriveMin + longtailMin;

    let verdict: JourneyCalculation["verdict"] = "safe";
    let verdictLabel: LText = {
      th: `ทันเรือรอบ ${chosenBoat} น. สบายๆ (มีเวลาเผื่อที่ท่าเรือ ${pierBufferMin} นาที)`,
      en: `Comfortable connection to ${chosenBoat} boat (${pierBufferMin} min pier buffer)`,
    };
    if (pierBufferMin < 15) {
      verdict = "risk";
      verdictLabel = {
        th: `เสี่ยงตกเรือรอบสุดท้าย (${chosenBoat} น.) — แนะนำเลือกไฟลต์เช้ากว่านี้ หรือพักในเมือง 1 คืน`,
        en: `High risk of missing last ${chosenBoat} boat — choose an earlier flight or stay overnight`,
      };
    } else if (pierBufferMin < 30) {
      verdict = "tight";
      verdictLabel = {
        th: `เวลาค่อนข้างกระชั้นชิด (เผื่อ ${pierBufferMin} นาที) — แนะนำใช้รถส่วนตัว ${hub.taxiOperator} + Fast-Track 1-QR`,
        en: `Tight connection (${pierBufferMin} min buffer) — private ${hub.taxiOperator} + 1-QR Fast-Track recommended`,
      };
    }

    const legs: JourneyLegBreakdown[] = [
      {
        id: "airport",
        kind: "airport",
        label: { th: `ลงเครื่อง & รับกระเป๋าที่ ${hub.airportCode}`, en: `Landing & baggage claim at ${hub.airportCode}` },
        startTime: params.flightTime,
        endTime: toTime(taxiDepartMin),
        durationMin: baggageMin,
        detail: params.isInternationalFlight
          ? { th: "เที่ยวบินระหว่างประเทศ (ตม. + รับกระเป๋า 40 นาที)", en: "International arrival (immigration + baggage 40m)" }
          : { th: "เที่ยวบินในประเทศ (ออกประตูผู้โดยสารขาเข้า 25 นาที)", en: "Domestic arrival (exit gate in 25m)" },
      },
      {
        id: "taxi",
        kind: "taxi",
        label: {
          th: isPrivateTaxi ? `แท็กซี่สนามบิน ${hub.taxiOperator} → ${hub.pierName.th}` : `รถตู้จอย Shared VIP → ${hub.pierName.th}`,
          en: isPrivateTaxi ? `${hub.taxiOperator} Private Taxi → ${hub.pierName.en}` : `Shared VIP Van → ${hub.pierName.en}`,
        },
        startTime: toTime(taxiDepartMin),
        endTime: toTime(pierArriveMin),
        durationMin: driveMin,
        detail: {
          th: `ระยะทาง ${hub.distanceKm} กม. · ${isPrivateTaxi ? "ออกรถทันทีไม่ต้องรอผู้โดยสารอื่น" : "รอรวมผู้โดยสาร 15 นาที"}`,
          en: `${hub.distanceKm} km · ${isPrivateTaxi ? "Direct departure, no waiting" : "Includes 15m passenger consolidation"}`,
        },
        note: isPeakTraffic ? { th: "รวมเผื่อรถติดช่วงชั่วโมงเร่งด่วน +15 นาทีแล้ว", en: "Includes +15m peak traffic buffer" } : undefined,
      },
      {
        id: "pier",
        kind: "pier",
        label: { th: `เช็คอิน Fast-Track ที่${hub.pierName.th}`, en: `Fast-Track check-in at ${hub.pierName.en}` },
        startTime: toTime(pierArriveMin),
        endTime: chosenBoat,
        durationMin: Math.max(0, pierBufferMin),
        detail: {
          th: `ใช้ 1-QR Fast-Track ประหยัดเวลาต่อคิวตั๋ว+อุทยานฯ ~${hub.pierStandardMin - hub.pierFastTrackMin} นาที`,
          en: `1-QR Fast-Track saves ~${hub.pierStandardMin - hub.pierFastTrackMin}m over standard ticket queues`,
        },
      },
      {
        id: "boat",
        kind: "boat",
        label: { th: `สปีดโบ๊ทข้ามทะเล → ${hub.islandName.th}`, en: `Speedboat crossing → ${hub.islandName.en}` },
        startTime: chosenBoat,
        endTime: toTime(pontoonArriveMin),
        durationMin: crossingMin,
        detail: {
          th: `ระดับน้ำท่าเรือตอนออก: ${tideAtPier.height.toFixed(1)} ม. (${tideAtPier.trend === "rising" ? "น้ำกำลังขึ้น" : "น้ำกำลังลง"})`,
          en: `Pier tide at departure: ${tideAtPier.height.toFixed(1)}m (${tideAtPier.trend})`,
        },
        note: pierChannelExtra > 0 ? { th: "น้ำลงต่ำมาก เผื่อเวลาร่องน้ำ +10 นาที", en: "Spring low tide channel buffer +10m" } : undefined,
      },
    ];

    if (longtailMin > 0) {
      legs.push({
        id: "longtail",
        kind: "longtail",
        label: { th: `เรือหางยาวจากโป๊ะ → หน้าหาดรีสอร์ท`, en: `Pontoon → Beachfront longtail` },
        startTime: toTime(pontoonArriveMin),
        endTime: toTime(beachArriveMin),
        durationMin: longtailMin,
        detail: beachAdvisory.title,
        note: beachAdvisory.extraMin > 0 ? beachAdvisory.detail : undefined,
      });
    }

    return {
      direction: "outbound",
      hub,
      verdict,
      verdictLabel,
      recommendedBoat: chosenBoat,
      totalDurationMin: Math.max(0, beachArriveMin - flightMin),
      pierBufferMin,
      trafficExtraMin,
      tideAtPier,
      tideAtBeach,
      beachAdvisory,
      legs,
    };
  }

  // RETURN DIRECTION: Calculate backwards from Return Flight departure time so traveler NEVER misses flight
  const airportCutoffMin = params.isInternationalFlight ? 120 : 60;
  const mustArriveAirportMin = flightMin - airportCutoffMin;
  const seaExtra = params.seaModerate ? 15 : 0;

  // Evaluate return boat slots (latest safe one first)
  let chosenBoat = hub.boatSlotsReturn[0];
  let bestMargin = -999;

  for (const slot of hub.boatSlotsReturn) {
    const slotMin = toMin(slot);
    const pierArr = slotMin + hub.boatCrossingMin + seaExtra + 15; // +15m disembark
    const isPeak = (pierArr >= 450 && pierArr <= 540) || (pierArr >= 990 && pierArr <= 1110);
    const airportArr = pierArr + baseDriveMin + (isPeak ? 15 : 0);
    const margin = mustArriveAirportMin - airportArr;
    if (margin >= 0) {
      chosenBoat = slot;
      bestMargin = margin;
    } else if (bestMargin < -900) {
      bestMargin = margin;
    }
  }

  const boatDepartMin = toMin(chosenBoat);
  const tideAtBeach = getTideAt(params.date, toTime(boatDepartMin - 30), hub.id);
  const beachAdvisory = getBeachLandingAdvisory(tideAtBeach, params.beach);
  const longtailMin = hub.longtailMin > 0 ? hub.longtailMin + beachAdvisory.extraMin : 0;
  const beachPickupMin = boatDepartMin - longtailMin - 15;

  const tideAtPier = getTideAt(params.date, toTime(boatDepartMin + hub.boatCrossingMin), hub.id);
  const crossingMin = hub.boatCrossingMin + seaExtra + (tideAtPier.level === "spring_low" ? 10 : 0);
  const pierArriveMin = boatDepartMin + crossingMin;
  const taxiDepartMin = pierArriveMin + 15;
  const isPeakTraffic = (taxiDepartMin >= 450 && taxiDepartMin <= 540) || (taxiDepartMin >= 990 && taxiDepartMin <= 1110);
  const trafficExtraMin = isPeakTraffic ? 15 : 0;
  const driveMin = baseDriveMin + trafficExtraMin;
  const airportArriveMin = taxiDepartMin + driveMin;
  const marginBeforeCutoff = mustArriveAirportMin - airportArriveMin;

  let verdict: JourneyCalculation["verdict"] = "safe";
  let verdictLabel: LText = {
    th: `ทันเที่ยวบิน ${params.flightTime} น. ปลอดภัย! ขึ้นเรือรอบ ${chosenBoat} น. (ถึงสนามบินก่อนเช็คอินปิด +${marginBeforeCutoff} นาที)`,
    en: `Safe for ${params.flightTime} flight! Take ${chosenBoat} boat (+${marginBeforeCutoff}m before check-in closes)`,
  };
  if (marginBeforeCutoff < 0) {
    verdict = "risk";
    verdictLabel = {
      th: `เสี่ยงตกเครื่อง! เที่ยวบิน ${params.flightTime} น. เช้าเกินไปสำหรับเรือรอบแรก (${chosenBoat} น.) — แนะนำเลื่อนไฟลต์หลัง ${toTime(airportArriveMin + airportCutoffMin)} น.`,
      en: `Flight risk! ${params.flightTime} is too early for the ${chosenBoat} boat — book a flight after ${toTime(airportArriveMin + airportCutoffMin)}`,
    };
  } else if (marginBeforeCutoff < 25) {
    verdict = "tight";
    verdictLabel = {
      th: `เวลาขากลับกระชั้นชิด (เหลือก่อนเช็คอินปิด ${marginBeforeCutoff} นาที) — แนะนำใช้แท็กซี่ส่วนตัว ${hub.taxiOperator}`,
      en: `Tight return margin (${marginBeforeCutoff}m before check-in cutoff) — private ${hub.taxiOperator} strongly advised`,
    };
  }

  const legs: JourneyLegBreakdown[] = [];
  if (longtailMin > 0) {
    legs.push({
      id: "longtail",
      kind: "longtail",
      label: { th: `รับจากหน้าหาดรีสอร์ท → โป๊ะกลางทะเล`, en: `Resort beachfront pickup → Floating pontoon` },
      startTime: toTime(beachPickupMin),
      endTime: toTime(beachPickupMin + longtailMin),
      durationMin: longtailMin,
      detail: beachAdvisory.title,
      note: beachAdvisory.extraMin > 0 ? beachAdvisory.detail : undefined,
    });
  }
  legs.push(
    {
      id: "boat",
      kind: "boat",
      label: { th: `สปีดโบ๊ทขากลับ → ${hub.pierName.th}`, en: `Return speedboat → ${hub.pierName.en}` },
      startTime: chosenBoat,
      endTime: toTime(pierArriveMin),
      durationMin: crossingMin,
      detail: {
        th: `ระดับน้ำตอนเข้าเทียบท่า: ${tideAtPier.height.toFixed(1)} ม. (${tideAtPier.trend === "rising" ? "น้ำขึ้น" : "น้ำลง"})`,
        en: `Pier tide on arrival: ${tideAtPier.height.toFixed(1)}m (${tideAtPier.trend})`,
      },
    },
    {
      id: "taxi",
      kind: "taxi",
      label: {
        th: isPrivateTaxi ? `แท็กซี่ ${hub.taxiOperator} → ${hub.airportCode}` : `รถตู้ VIP → ${hub.airportCode}`,
        en: isPrivateTaxi ? `${hub.taxiOperator} Taxi → ${hub.airportCode}` : `Shared VIP Van → ${hub.airportCode}`,
      },
      startTime: toTime(taxiDepartMin),
      endTime: toTime(airportArriveMin),
      durationMin: driveMin,
      detail: {
        th: `ระยะทาง ${hub.distanceKm} กม. · รถรอรับหน้าท่าเรือทันทีหลังเรือเทียบ`,
        en: `${hub.distanceKm} km · Driver waiting at pier exit`,
      },
      note: isPeakTraffic ? { th: "รวมเผื่อรถติดช่วงเย็นเข้าตัวเมือง +15 นาทีแล้ว", en: "Includes +15m city approach traffic buffer" } : undefined,
    },
    {
      id: "airport",
      kind: "airport",
      label: { th: `เช็คอินและขึ้นเครื่องที่ ${hub.airportCode}`, en: `Check-in & boarding at ${hub.airportCode}` },
      startTime: toTime(airportArriveMin),
      endTime: params.flightTime,
      durationMin: Math.max(0, flightMin - airportArriveMin),
      detail: {
        th: `เคาน์เตอร์เช็คอินปิดเวลา ${toTime(mustArriveAirportMin)} น. (${airportCutoffMin} นาทีก่อนเครื่องออก)`,
        en: `Check-in closes at ${toTime(mustArriveAirportMin)} (${airportCutoffMin}m before departure)`,
      },
    },
  );

  return {
    direction: "return",
    hub,
    verdict,
    verdictLabel,
    recommendedBoat: chosenBoat,
    totalDurationMin: Math.max(0, airportArriveMin - beachPickupMin),
    pierBufferMin: marginBeforeCutoff,
    trafficExtraMin,
    tideAtPier,
    tideAtBeach,
    beachAdvisory,
    legs,
  };
}
