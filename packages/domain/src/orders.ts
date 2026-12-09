/**
 * SEATOO v10.1 — Unified Trip Cart, Smart Park-Fee Deduplication, Time-Conflict Guard,
 * Multi-Pillar Bundle Discount, and Color-Coded Offline QR Vouchers (Domain Layer).
 * Pure TypeScript — safe for both client UI (live cart calculations) and server checkout (authoritative pricing).
 */
import { addDays } from "./clock";
import { SUPPORT_HOURS, SUPPORT_PHONE, SUPPORT_WHATSAPP } from "./contact";
import { BOOKABLE_SLUGS, findCatalogItem, perPersonPrice, type CatalogKind, type ConfirmationMode, type PricingUnit } from "./marketplace";
import type { LText, PassengerManifestEntry } from "./types";

export const PARK_FEE_INTL_THB = 200;
export const PARK_FEE_THAI_THB = 40;
export const PARK_PASS_VALID_DAYS = 5;

export interface CartLineInput {
  /** Client-side stable row ID (optional; generated if absent). */
  id?: string;
  itemSlug: string;
  optionId: string;
  /** YYYY-MM-DD (travel date or check-in date). */
  date: string;
  /** Number of travellers (or nights when option unit is "night"). */
  pax: number;
  note?: string;
  /** Set when added from a resort white-label link `/r/[resort]` for affiliate attribution. */
  whiteLabelResort?: string;
}

export interface EvaluatedCartLine {
  id: string;
  itemSlug: string;
  optionId: string;
  kind: CatalogKind;
  category: string;
  confirmation: ConfirmationMode;
  routeId: string;
  title: LText;
  optionName: LText;
  image: string;
  date: string;
  pax: number;
  unit: PricingUnit;
  unitPriceThb: number;
  lineTotalThb: number;
  perPersonThb: number;
  boatsNeeded: number;
  usesParkPass: boolean;
  meetingPoint: LText;
  weatherPromise: LText;
  timeLabel: string;
  resortSlug?: string;
  note?: string;
  whiteLabelResort?: string;
}

export interface ParkPassDedup {
  applies: boolean;
  coveredItemCount: number;
  firstDate?: string;
  validUntil?: string;
  savedIntlPerPax: number;
  savedThaiPerPax: number;
}

export type CartConflictCode = "same_day_activities" | "arrival_activity_conflict";

export interface CartConflict {
  code: CartConflictCode;
  severity: "warning";
  date: string;
  suggestedDate: string;
  lineIds: string[];
  message: LText;
}

export interface CartEvaluation {
  lines: EvaluatedCartLine[];
  pillars: CatalogKind[];
  subtotalThb: number;
  bundleDiscountRate: number;
  bundleDiscountThb: number;
  totalThb: number;
  confirmationMode: ConfirmationMode;
  parkPassDedup: ParkPassDedup;
  conflicts: CartConflict[];
  /** Suggested next pillar to unlock bundle savings (when < 2 pillars). */
  nextBundleHint?: LText;
  /** Items left out because they can't be paid for yet (GL-2) — the server refuses an order that has any. */
  notBookable: string[];
}

export type VoucherColor = "navy" | "teal" | "sand";
export type VoucherStatus = "issued" | "redeemed" | "cancelled";
export type OperatorRunStatus = "pending_ack" | "accepted" | "picked_up" | "completed";

export interface VoucherBriefing {
  meetingTime: string;
  pickupSpot: LText;
  checklist: LText[];
  conciergePhone: string;
  conciergeWhatsapp: string;
  operatorNote: LText;
}

export interface OrderVoucher {
  voucherCode: string;
  lineId: string;
  kind: CatalogKind;
  color: VoucherColor;
  status: VoucherStatus;
  itemSlug: string;
  title: LText;
  optionName: LText;
  date: string;
  pax: number;
  unit: PricingUnit;
  lineTotalThb: number;
  image: string;
  meetingPoint: LText;
  weatherPromise: LText;
  briefing: VoucherBriefing;
  /** Secret opaque token for 1-tap LINE Magic Link `/operator/run/[token]` (no login required). */
  magicToken?: string;
  /** Local boat captain / operator progress milestone. */
  operatorStatus?: OperatorRunStatus;
  operatorAcceptedAt?: string;
  pickedUpAt?: string;
  redeemedAt?: string;
  redeemedBy?: string;
}

export type MarketplaceOrderStatus = "pending_payment" | "confirmed" | "cancelled";

export interface MarketplaceOrder {
  code: string;
  status: MarketplaceOrderStatus;
  /** Client-supplied idempotency key (P-27) so retries after network drop return the existing order. */
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
  paidAt?: string;
  contact: {
    name: string;
    phone: string;
    email?: string;
  };
  passengers: PassengerManifestEntry[];
  /** Set when ID/passport numbers were masked after the trip (PDPA retention). */
  idsPurgedAt?: string;
  items: EvaluatedCartLine[];
  vouchers: OrderVoucher[];
  pricing: {
    subtotalThb: number;
    bundleDiscountRate: number;
    bundleDiscountThb: number;
    pointsRedeemed?: number;
    pointsDiscountThb?: number;
    totalThb: number;
  };
  /** SEATOO Points credited to the guest upon payment confirmation (v10.1 Phase 4). */
  pointsEarned?: number;
  parkPassDedup: ParkPassDedup;
  conflicts: CartConflict[];
  confirmationMode: ConfirmationMode;
  whiteLabelResort?: string;
  payment?: {
    method: "card" | "promptpay";
    provider: "stripe" | "sandbox";
    chargeId?: string;
    paidAt?: string;
  };
}

export function voucherColorOf(kind: CatalogKind): VoucherColor {
  if (kind === "transfer") return "navy";
  if (kind === "activity") return "teal";
  return "sand";
}

function diffDays(a: string, b: string): number {
  const ta = Date.parse(`${a}T00:00:00Z`);
  const tb = Date.parse(`${b}T00:00:00Z`);
  if (!Number.isFinite(ta) || !Number.isFinite(tb)) return 999;
  return Math.round((tb - ta) / 86_400_000);
}

/**
 * Authoritative pure cart evaluation used on BOTH Web/App client and Server `POST /api/v1/orders`.
 * - Resolves every item from the curated catalog (never trusts client prices)
 * - Skips items that aren't bookable yet (GL-2) and lists them in `notBookable`
 * - Calculates Multi-Pillar Bundle Discount (5% for 2 pillars, 8% for 3 pillars, rounded to ฿10) on partner items only — never on the core transfer (GL-3)
 * - Runs Smart 5-Day Tarutao Park-Fee Deduplication
 * - Runs Time-Conflict Guard (arrival day vs morning sea trip, and overlapping same-day activities)
 */
export interface EvaluateCartOptions {
  /** Which items can be paid for. Default = `BOOKABLE_SLUGS` (signed partners only). Tests pass their own. */
  isBookable?: (slug: string) => boolean;
}

export function evaluateCart(inputs: CartLineInput[], opts: EvaluateCartOptions = {}): CartEvaluation {
  const isBookable = opts.isBookable ?? ((slug: string) => BOOKABLE_SLUGS.has(slug));
  const lines: EvaluatedCartLine[] = [];
  const notBookable: string[] = [];

  for (let i = 0; i < inputs.length; i++) {
    const raw = inputs[i];
    const item = findCatalogItem(raw.itemSlug);
    if (!item) continue;
    if (!isBookable(item.slug)) {
      notBookable.push(item.slug);
      continue;
    }
    const opt = item.options.find((o) => o.id === raw.optionId) ?? item.options[0];
    if (!opt) continue;
    const pax = Math.max(1, Math.min(20, Math.floor(Number(raw.pax) || 1)));
    const calc = perPersonPrice(opt, pax);
    const date = /^\d{4}-\d{2}-\d{2}$/.test(raw.date) ? raw.date : "2026-12-10";

    lines.push({
      id: raw.id || `line-${i + 1}-${item.slug}`,
      itemSlug: item.slug,
      optionId: opt.id,
      kind: item.kind,
      category: item.category,
      confirmation: item.confirmation,
      routeId: item.routeId,
      title: item.title,
      optionName: opt.name,
      image: item.image,
      date,
      pax,
      unit: opt.unit,
      unitPriceThb: opt.priceThb,
      lineTotalThb: calc.totalThb,
      perPersonThb: calc.perPersonThb,
      boatsNeeded: calc.boatsNeeded,
      usesParkPass: Boolean(item.usesParkPass),
      meetingPoint: item.meetingPoint,
      weatherPromise: item.weatherPromise,
      timeLabel: item.itinerary[0]?.time ?? (item.kind === "stay" ? "14:00" : "09:00"),
      resortSlug: item.resortSlug,
      note: raw.note?.trim() || undefined,
      whiteLabelResort: raw.whiteLabelResort?.trim() || undefined,
    });
  }

  // Sort chronologically for clean Day-by-Day checkout & wallet display
  const kindOrder: Record<CatalogKind, number> = { transfer: 0, stay: 1, activity: 2 };
  lines.sort((a, b) => a.date.localeCompare(b.date) || kindOrder[a.kind] - kindOrder[b.kind]);

  const subtotalThb = lines.reduce((sum, l) => sum + l.lineTotalThb, 0);
  const pillars = Array.from(new Set(lines.map((l) => l.kind)));
  const bundleDiscountRate = pillars.length >= 3 ? 0.08 : pillars.length === 2 ? 0.05 : 0;
  // GL-3: the bundle discount never cuts the core transfer (car + boat) — only partner stays/activities.
  const discountableThb = lines.filter((l) => l.kind !== "transfer").reduce((sum, l) => sum + l.lineTotalThb, 0);
  const bundleDiscountThb = bundleDiscountRate > 0 ? Math.round((discountableThb * bundleDiscountRate) / 10) * 10 : 0;
  const totalThb = Math.max(0, subtotalThb - bundleDiscountThb);
  const confirmationMode: ConfirmationMode = lines.some((l) => l.confirmation === "request") ? "request" : "instant";

  // Smart Park-Fee Deduplication (5-day Tarutao National Park pass)
  const parkLines = lines.filter((l) => l.usesParkPass);
  let parkPassDedup: ParkPassDedup = {
    applies: false,
    coveredItemCount: parkLines.length,
    savedIntlPerPax: 0,
    savedThaiPerPax: 0,
  };
  if (parkLines.length >= 1) {
    const firstDate = parkLines[0].date;
    const within5Days = parkLines.filter((l) => Math.abs(diffDays(firstDate, l.date)) < PARK_PASS_VALID_DAYS);
    const repeatCount = Math.max(0, within5Days.length - 1);
    parkPassDedup = {
      applies: within5Days.length >= 2,
      coveredItemCount: within5Days.length,
      firstDate,
      validUntil: addDays(firstDate, PARK_PASS_VALID_DAYS - 1),
      savedIntlPerPax: repeatCount * PARK_FEE_INTL_THB,
      savedThaiPerPax: repeatCount * PARK_FEE_THAI_THB,
    };
  }

  // Time-Conflict Guard
  const conflicts: CartConflict[] = [];

  // 1) Arrival transfer vs morning sea activity on the exact same date
  const inboundTransfers = lines.filter(
    (l) =>
      l.kind === "transfer" &&
      (l.itemSlug === "hdy-lipe-roundtrip" || l.itemSlug === "pak-bara-lipe-speedboat" || l.itemSlug === "hdy-pak-bara-van"),
  );
  const morningActivities = lines.filter((l) => l.kind === "activity" && !l.itemSlug.includes("sunset"));
  for (const tr of inboundTransfers) {
    for (const act of morningActivities) {
      if (act.date === tr.date) {
        const nextDay = addDays(act.date, 1);
        conflicts.push({
          code: "arrival_activity_conflict",
          severity: "warning",
          date: act.date,
          suggestedDate: nextDay,
          lineIds: [tr.id, act.id],
          message: {
            th: `วันเดินทางถึง (${act.date}) รถ–เรือถึงเกาะช่วงบ่าย ไม่ทันรอบดำน้ำเช้า 09:30 น. แนะนำเลื่อนทริปดำน้ำเป็นวันที่ ${nextDay}`,
            en: `Your inbound transfer on ${act.date} arrives in the afternoon, after the 09:30 morning boat. Move your sea trip to ${nextDay} for a smooth day.`,
          },
        });
      }
    }
  }

  // 2) Two or more sea activities on the same date (except morning + sunset combo)
  const activitiesByDate = new Map<string, EvaluatedCartLine[]>();
  for (const l of lines) {
    if (l.kind !== "activity") continue;
    const list = activitiesByDate.get(l.date) ?? [];
    list.push(l);
    activitiesByDate.set(l.date, list);
  }
  for (const [date, list] of activitiesByDate.entries()) {
    const daytime = list.filter((x) => !x.itemSlug.includes("sunset"));
    if (daytime.length >= 2) {
      const nextDay = addDays(date, 1);
      conflicts.push({
        code: "same_day_activities",
        severity: "warning",
        date,
        suggestedDate: nextDay,
        lineIds: daytime.map((x) => x.id),
        message: {
          th: `มีทริปดำน้ำเต็มวัน ${daytime.length} รายการในวันเดียวกัน (${date}) แนะนำแยกอีกรายการไปวันที่ ${nextDay}`,
          en: `You have ${daytime.length} full-day sea trips on ${date}. Consider moving one to ${nextDay} so they don't overlap.`,
        },
      });
    }
  }

  let nextBundleHint: LText | undefined;
  if (pillars.length === 1) {
    if (pillars[0] === "transfer") {
      nextBundleHint = {
        th: "เพิ่มทริปดำน้ำหรือที่พักอีก 1 รายการ รับส่วนลด Trip Bundle ทันที 5%!",
        en: "Add a sea trip or island stay to unlock an instant 5% Trip Bundle discount!",
      };
    } else {
      nextBundleHint = {
        th: "เพิ่มตั๋วรถ–เรือรับส่งอีก 1 รายการ รับส่วนลด Trip Bundle ทันที 5% + ใช้บัตรอุทยานใบเดียวกัน!",
        en: "Add your airport transfer or speedboat to unlock 5% Bundle Savings + share 1 Tarutao Park Pass!",
      };
    }
  } else if (pillars.length === 2) {
    nextBundleHint = {
      th: "ปลดล็อกส่วนลด Bundle 5% แล้ว! เพิ่มครบ 3 หมวดรับเพิ่มเป็น 8%",
      en: "5% Bundle Discount unlocked! Combine all 3 pillars for 8% off.",
    };
  }

  return {
    lines,
    notBookable,
    pillars,
    subtotalThb,
    bundleDiscountRate,
    bundleDiscountThb,
    totalThb,
    confirmationMode,
    parkPassDedup,
    conflicts,
    nextBundleHint,
  };
}

/** Builds Color-Coded QR Vouchers + Tomorrow's Briefing for a confirmed Marketplace Order. */
export function buildVouchersForOrder(orderCode: string, items: EvaluatedCartLine[]): OrderVoucher[] {
  return items.map((line, index) => {
    const prefix = line.kind === "transfer" ? "TR" : line.kind === "activity" ? "AC" : "ST";
    const voucherCode = `${orderCode}-${prefix}${index + 1}`;
    const briefing: VoucherBriefing = buildBriefingForLine(line);
    return {
      voucherCode,
      lineId: line.id,
      kind: line.kind,
      color: voucherColorOf(line.kind),
      status: "issued",
      itemSlug: line.itemSlug,
      title: line.title,
      optionName: line.optionName,
      date: line.date,
      pax: line.pax,
      unit: line.unit,
      lineTotalThb: line.lineTotalThb,
      image: line.image,
      meetingPoint: line.meetingPoint,
      weatherPromise: line.weatherPromise,
      briefing,
    };
  });
}

function buildBriefingForLine(line: EvaluatedCartLine): VoucherBriefing {
  if (line.kind === "transfer") {
    return {
      meetingTime: line.timeLabel || "Gate 4 / 08:30",
      pickupSpot: line.meetingPoint,
      checklist: [
        {
          th: "เปิด QR สีน้ำเงินเข้ม (Navy) ให้คนขับหรือเจ้าหน้าที่ท่าเรือสแกน (ใช้ได้แบบออฟไลน์)",
          en: "Show this Navy QR to your driver or Pier Host (works offline)",
        },
        { th: "เตรียมพาสปอร์ต/บัตรประชาชนสำหรับลงทะเบียนเรือกรมเจ้าท่า", en: "Keep passport or Thai ID ready for Marine Dept manifest" },
        {
          th: "ค่าอุทยานตะรุเตา (฿200 ต่างชาติ / ฿40 ไทย) ชำระครั้งเดียวที่ท่าเรือ ใช้ได้ 5 วัน",
          en: "Pay Tarutao Park fee once at pier (฿200 intl / ฿40 Thai) — valid 5 days",
        },
      ],
      conciergePhone: SUPPORT_PHONE,
      conciergeWhatsapp: SUPPORT_WHATSAPP,
      operatorNote: {
        th: "ทีม SEATOO ส่งชื่อคนขับและทะเบียนรถทาง WhatsApp ก่อนเดินทาง พร้อมการันตีถึงเกาะ (เที่ยวบินที่ร่วมโปรแกรม)",
        en: "SEATOO Auto-Dispatch confirms your driver & van plate 12h prior — backed by our Seamless Arrival Guarantee.",
      },
    };
  }
  if (line.kind === "activity") {
    return {
      meetingTime: line.timeLabel || "09:15",
      pickupSpot: line.meetingPoint,
      checklist: [
        { th: "พกบัตรอุทยานตะรุเตาใบเดิม (ไม่เสียค่าเข้าซ้ำภายใน 5 วัน)", en: "Bring your existing 5-day Tarutao Park ticket (no repeat fee)" },
        {
          th: "ครีมกันแดด Reef-Safe, ชุดว่ายน้ำ, กระเป๋ากันน้ำ (หน้ากาก+ตีนกบรวมให้แล้ว)",
          en: "Reef-safe sunscreen, swimwear, dry bag (mask & fins included)",
        },
        { th: "ยื่น QR สีเขียวน้ำทะเล (Teal) ให้กัปตันเรือสแกนก่อนขึ้นเรือ", en: "Show this Teal QR to your boat captain before boarding" },
      ],
      conciergePhone: SUPPORT_PHONE,
      conciergeWhatsapp: SUPPORT_WHATSAPP,
      operatorNote: {
        th: "ถ้ากัปตันงดออกเรือเพราะคลื่นลม เราคืนเงินเต็มจำนวน หรือยกเลิกแล้วจองใหม่",
        en: "If the captain cancels for sea conditions, we refund you in full, or you can cancel and book again.",
      },
    };
  }
  return {
    meetingTime: "14:00 Check-in",
    pickupSpot: line.meetingPoint,
    checklist: [
      {
        th: "แสดง QR สีทรายทอง (Sand) ที่แผนกต้อนรับรีสอร์ตพร้อมบัตรประชาชน/พาสปอร์ต",
        en: "Present this Sand QR at resort front desk with ID/passport",
      },
      {
        th: "ฟร้อนท์รีสอร์ตได้รับแจ้งเวลาเรือเทียบหน้าหาดล่วงหน้าจาก SEATOO แล้ว",
        en: "Resort front desk receives your boat ETA automatically from SEATOO",
      },
      {
        th: "หากมีรถ–เรือในออเดอร์เดียวกัน ทีมงานจะรอรับกระเป๋าที่หน้าหาดทันที",
        en: "If paired with SEATOO transfer, staff meet you right at the beachfront",
      },
    ],
    conciergePhone: SUPPORT_PHONE,
    conciergeWhatsapp: SUPPORT_WHATSAPP,
    operatorNote: {
      th: `ยืนยันห้องพักกับรีสอร์ตแล้ว ติดต่อทีม SEATOO ทาง WhatsApp ได้${SUPPORT_HOURS.th}`,
      en: `Resort stay confirmed. Message the SEATOO team on WhatsApp, ${SUPPORT_HOURS.en}.`,
    },
  };
}

/** Picks the next upcoming issued voucher (on or after today) for the "Tomorrow's Briefing" card. */
export function getNextBriefingVoucher(order: MarketplaceOrder, todayIso: string): OrderVoucher | null {
  const active = order.vouchers.filter((v) => v.status !== "cancelled");
  if (!active.length) return null;
  const upcoming = active.find((v) => v.date >= todayIso && v.status === "issued");
  return upcoming ?? active.find((v) => v.status === "issued") ?? active[0];
}
