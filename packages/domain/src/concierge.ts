/**
 * SEATOO Concierge — Master Edition v8.0 (Auto-Ops & Data-Driven):
 * HDY airport (Gate 4 Auto-Dispatch, 0 airport staff) → Pak Bara pier (1 Lean Pier Host) → Koh Lipe,
 * round trip, per person. 100% Cashless Pontoon Handover.
 *
 * Pure TypeScript: shared by the web app and the mobile clients.
 * All money is in THB.
 */
import { BOAT_SLOTS, FLIGHTS } from "./schedule";
import { toMin, toTime } from "./clock";
import type { LText, PassengerManifestEntry } from "./types";

// ---------------------------------------------------------------------------
// Product & pricing (C-1, v8.0 Auto-Ops)
// ---------------------------------------------------------------------------

/** Cashless beach longtail transfer from the Koh Lipe pontoon — included in the 3,400 THB price. */
export const PONTOON_LONGTAIL_THB = 50;

/** Master Edition v8.0 Lean Auto-Ops operating parameters & Validation Gate thresholds. */
export const AUTO_OPS_CONFIG = {
  airportStaffCount: 0,
  pierHostCount: 1,
  pickupGate: "Gate 4",
  pierCounter: "Counter B",
  pierPreArrivalMin: 15,
  vanExpectedMin: 105,
  boatExpectedMin: 75,
  leanOpexMonthlyThb: 35000,
  scaleOpexMonthlyThb: 90000,
  validationGatePaxMin: 60,
  validationGatePaxTarget: 100,
  validationGateMarginMinThb: 800,
  validationGateCompletionPct: 98,
} as const;

export const CONCIERGE = {
  id: "hdy-lipe-roundtrip",
  name: { th: "SEATOO Concierge หาดใหญ่ (HDY) → เกาะหลีเป๊ะ ไป–กลับ", en: "SEATOO Concierge HDY → Koh Lipe, round trip" } as LText,
  pricePerPerson: 3400,
  priceUsdDisplay: 99,
  /** Commission paid to the referring resort, as a share of the booking total. */
  resortCommissionRate: 0.1,
  maxPaxPerBooking: 6,
  /** Included in the price: Gate 4 Auto-Dispatch van, speedboat, 100% cashless pontoon longtail, pier fee, luggage, Pier Host. */
  included: [
    {
      th: "รถตู้รับที่ Gate 4 สนามบินหาดใหญ่ ↔ ท่าเรือปากบารา (ทีม SEATOO ส่งชื่อคนขับ+ทะเบียนทาง WhatsApp)",
      en: "Van from HDY Gate 4 ↔ Pak Bara pier (SEATOO sends driver name & plate on WhatsApp)",
    },
    {
      th: "สปีดโบ๊ท ปากบารา ↔ เกาะหลีเป๊ะ พร้อมเจ้าหน้าที่ SEATOO ที่ท่าเรือ (Counter B)",
      en: "Speedboat Pak Bara ↔ Koh Lipe with SEATOO Pier Host (Counter B)",
    },
    {
      th: "เรือหางยาวหน้าโป๊ะ (฿50/คน) + ค่าท่าเรือ + กระเป๋า — รวมในราคาแล้ว",
      en: "Pontoon longtail (฿50/pax), pier fee & luggage — included in the price",
    },
    {
      th: "ทีม SEATOO ดูเที่ยวบินของคุณ + ประสานงานรับส่งถึงหน้าหาด",
      en: "The SEATOO team watches your flight + coordinates your beach arrival",
    },
    {
      th: "การันตีถึงเกาะ (เลื่อนเรือฟรี / จัดหาหรือคืนค่าที่พัก 1 คืน เมื่อเที่ยวบินที่เข้าเงื่อนไขดีเลย์)",
      en: "Seamless Arrival Guarantee (free boat rollover / one night arranged or reimbursed when an eligible flight is delayed)",
    },
  ] as LText[],
  /** Not included: paid on site (government fee, shown up front). */
  parkFeeIntlOnSite: 200,
  parkFeeThaiOnSite: 40,
} as const;

export type BookingSource = { type: "direct" } | { type: "resort"; resortSlug: string };

export interface ConciergeQuote {
  productId: string;
  pax: number;
  pricePerPerson: number;
  total: number;
  resortCommission: number;
  /** Park fee the guests pay on site (not part of `total`). */
  parkFeeDueOnSite: number;
  estimatedCost: number;
  estimatedContribution: number;
}

/** What the guest pays: price × pax, clamped to 1–maxPaxPerBooking. The full quote with costs is server-only (@seatoo/server/quote). */
export function guestTotal(pax: number): { pax: number; total: number } {
  const n = clampPax(pax);
  return { pax: n, total: CONCIERGE.pricePerPerson * n };
}

export function clampPax(pax: number) {
  return Math.max(1, Math.min(CONCIERGE.maxPaxPerBooking, Math.floor(pax)));
}

// ---------------------------------------------------------------------------
// Connection cutoff (C-2)
// cutoff = boat check-in close − baggage − van − delay buffer
// e.g. 13:30 boat, check-in closes 30 min before → 13:00 − 45 − 120 − 60 = 09:15
// ---------------------------------------------------------------------------

export const CUTOFF_CONFIG = {
  checkinCloseBeforeBoatMin: 30,
  baggageMin: 45,
  vanMin: 120,
  delayBufferMin: 60,
  /**
   * Latest boat the guarantee is sold against. Deck v7.1 assumes 13:30 is the last
   * same-day boat; the catalog lists a 15:30 slot that is NOT yet confirmed by field check.
   */
  lastGuaranteedBoat: "13:30",
} as const;

/**
 * R-21: same-day bookings close this many minutes before the flight lands — the team needs time
 * to dispatch a van to Gate 4. After that, today's date returns `too_late_today`.
 */
export const SAME_DAY_LEAD_MIN = 120;

/** True when `date` is today (Bangkok) and it is already too late to arrange the van for this flight. */
export function tooLateToday(date: string, todayBkk: string, nowHHMM: string, scheduledArrival: string, leadMin = SAME_DAY_LEAD_MIN) {
  if (date !== todayBkk) return false;
  const toMin = (t: string) => {
    const [h, m] = t.split(":").map(Number);
    return h * 60 + m;
  };
  return toMin(nowHHMM) > toMin(scheduledArrival) - leadMin;
}

export interface CutoffConfig {
  readonly checkinCloseBeforeBoatMin: number;
  readonly baggageMin: number;
  readonly vanMin: number;
  readonly delayBufferMin: number;
  readonly lastGuaranteedBoat: string;
}

export function connectionCutoff(boatTime: string, cfg: CutoffConfig = CUTOFF_CONFIG): string {
  return toTime(toMin(boatTime) - cfg.checkinCloseBeforeBoatMin - cfg.baggageMin - cfg.vanMin - cfg.delayBufferMin);
}

/** Latest time the guest can actually be at the gate-out and still make the boat (cutoff + buffer). */
export function hardDeadline(boatTime: string, cfg: CutoffConfig = CUTOFF_CONFIG): string {
  return toTime(toMin(boatTime) - cfg.checkinCloseBeforeBoatMin - cfg.baggageMin - cfg.vanMin);
}

export function guaranteedBoats(cfg: CutoffConfig = CUTOFF_CONFIG): string[] {
  const last = toMin(cfg.lastGuaranteedBoat);
  return Array.from(new Set(BOAT_SLOTS.map((s) => s.time)))
    .filter((t) => toMin(t) <= last)
    .sort((a, b) => toMin(a) - toMin(b));
}

// ---------------------------------------------------------------------------
// Inbound (return) cutoff (Master Edition v8.0)
// 09:30 boat → earliest HDY departure 15:30 (90m boat + 30m pier + 120m van + 120m airport check-in = 360m)
// ---------------------------------------------------------------------------

export const INBOUND_CUTOFF_CONFIG = {
  boatToPierMin: 90,
  pierTransferMin: 30,
  vanToAirportMin: 120,
  airportCheckinMin: 120,
} as const;

/** Earliest safe HDY departure time for a given Koh Lipe return boat (e.g. 09:30 → 15:30). */
export function inboundMinFlightTime(boatTime: string, cfg = INBOUND_CUTOFF_CONFIG): string {
  return toTime(toMin(boatTime) + cfg.boatToPierMin + cfg.pierTransferMin + cfg.vanToAirportMin + cfg.airportCheckinMin);
}

/** Does a return flight departing HDY at `departHdy` meet the v8.0 Inbound Cutoff for `boatTime`? */
export function isReturnFlightEligible(boatTime: string, departHdy: string, cfg = INBOUND_CUTOFF_CONFIG): boolean {
  return toMin(departHdy) >= toMin(inboundMinFlightTime(boatTime, cfg));
}

// ---------------------------------------------------------------------------
// Eligibility (C-3)
// ---------------------------------------------------------------------------

export interface Eligibility {
  flightCode: string;
  scheduledArrival: string | null;
  eligible: boolean;
  /** Earliest guaranteed boat whose cutoff the flight meets. */
  boat?: string;
  cutoff?: string;
  /** Minutes between scheduled arrival and the cutoff (≥ 0 when eligible). */
  slackMin?: number;
  reason?: "unknown_flight" | "lands_after_cutoff";
  /** Cutoff of the last guaranteed boat, to explain ineligibility. */
  latestCutoff: string;
}

export function normalizeFlightCode(code: string) {
  return code.replace(/\s+/g, "").toUpperCase();
}

export function findScheduledFlight(code: string) {
  const c = normalizeFlightCode(code);
  return FLIGHTS.find((f) => normalizeFlightCode(f.code) === c);
}

export function eligibilityFor(flightCode: string, scheduledArrival?: string, cfg = CUTOFF_CONFIG): Eligibility {
  const code = normalizeFlightCode(flightCode);
  const arrival = scheduledArrival ?? findScheduledFlight(code)?.arrive ?? null;
  const boats = guaranteedBoats(cfg);
  const latestCutoff = connectionCutoff(boats[boats.length - 1] ?? cfg.lastGuaranteedBoat, cfg);
  if (!arrival) return { flightCode: code, scheduledArrival: null, eligible: false, reason: "unknown_flight", latestCutoff };
  for (const boat of boats) {
    const cutoff = connectionCutoff(boat, cfg);
    const slack = toMin(cutoff) - toMin(arrival);
    if (slack >= 0) return { flightCode: code, scheduledArrival: arrival, eligible: true, boat, cutoff, slackMin: slack, latestCutoff };
  }
  return { flightCode: code, scheduledArrival: arrival, eligible: false, reason: "lands_after_cutoff", latestCutoff };
}

export function eligibleFlights(cfg = CUTOFF_CONFIG) {
  return FLIGHTS.map((f) => ({ flight: f, eligibility: eligibilityFor(f.code, f.arrive, cfg) }));
}

// ---------------------------------------------------------------------------
// Pilot quota per flight (C-3)
// ---------------------------------------------------------------------------

/** Pilot cap per flight per day so one bad delay can't strand a whole boatload (deck: 4–6). */
export const QUOTA_PER_FLIGHT = 4;

export function quotaKey(date: string, flightCode: string) {
  return `${date}|${normalizeFlightCode(flightCode)}`;
}

/** Unpaid bookings hold their seats this long; the hold restarts when a payment attempt starts. */
export const PENDING_HOLD_MINUTES = 30;

export function seatsLeftOnFlight(bookedPax: number, quota = QUOTA_PER_FLIGHT) {
  return Math.max(0, quota - bookedPax);
}

// ---------------------------------------------------------------------------
// Booking record (shared shape for web, API and app)
// ---------------------------------------------------------------------------

export type ConciergeStatus = "pending_payment" | "confirmed" | "completed" | "cancelled";

export type DispatchStatus = "unassigned" | "assigned" | "at_gate_4" | "picked_up" | "arrived_pier";

/** Auto-Dispatch van & driver assignment at HDY Gate 4 (Master Edition v8.0). */
export interface DispatchAssignment {
  driverId?: string;
  driverName: string;
  driverPhoto?: string;
  driverPhone?: string;
  vanPlate: string;
  vanTime: string;
  pickupPoint: string;
  status: DispatchStatus;
  assignedAt: string;
  assignedBy: string;
  /** Last time the guest was notified via WhatsApp about this driver/van. */
  notifiedAt?: string;
}

/** Guest-safe view of Auto-Dispatch (no internal staff metadata). */
export interface PublicDispatch {
  driverName: string;
  driverPhoto?: string;
  vanPlate: string;
  vanTime: string;
  pickupPoint: string;
  status: DispatchStatus;
}

/** Real-world timestamps captured across the route for Dynamic Cutoff & SLA tracking (v8.0). */
export interface RouteTelemetry {
  flightLandedAt?: string;
  gate4ArrivedAt?: string;
  gate4PickedUpAt?: string;
  pierArrivedAt?: string;
  boatDepartedAt?: string;
  beachArrivedAt?: string;
  /** Guest fallback confirmation on the ticket page (Zero Staff at Airport safety net). */
  guestMetDriverAt?: string;
  guestNeedsHelpAt?: string;
}

/** Deduplication log for automated 3-moment WhatsApp / LINE triggers (v8.0). */
export interface AutomationState {
  dispatchSentAt?: string;
  delayNotifiedAt?: string;
  delayNotifiedRevised?: string;
  pierPreArrivalSentAt?: string;
  pierWelcomeSentAt?: string;
  arrivalSyncSentAt?: string;
  arrivalSyncProvider?: string;
}

export interface ConciergeBooking {
  code: string;
  productId: string;
  userId?: string;
  /** Client-supplied idempotency key (P-27) so retries never create duplicate bookings or consume double quota. */
  idempotencyKey?: string;
  createdAt: string;
  status: ConciergeStatus;
  source: BookingSource;
  /** Island route (I-1). Missing on bookings made before multi-route = Koh Lipe. */
  route?: import("./routes").RouteId;
  /** Optional villa / room number for the resort LINE Arrival Sync (v8.0). */
  roomNumber?: string;
  contact: { name: string; phone: string; email?: string; whatsapp?: string };
  passengers: PassengerManifestEntry[];
  pdpaAcceptedAt: string;
  /** Set when ID/passport numbers were masked, ID_RETENTION_DAYS after the trip (PDPA retention). */
  idsPurgedAt?: string;
  /** Outbound */
  date: string;
  flight: { code: string; scheduledArrival: string };
  boat: string;
  cutoff: string;
  /** Return */
  returnDate: string;
  returnBoat?: string;
  quote: ConciergeQuote;
  /** While pending_payment: seats are released after this time (status → cancelled, reason payment_timeout). */
  holdExpiresAt?: string;
  /** `refunded`: ops refunded the full amount before the trip (P-20). */
  cancelReason?: "payment_timeout" | "ops" | "refunded" | "too_late_today";
  payment?: {
    method: "card" | "promptpay";
    chargeId?: string;
    paidAt?: string;
    /** Money arrived after the hold expired and the flight was already full: ops must refund. */
    lateRefundRequired?: boolean;
    /** Why the refund is due (A2): paid after the hold and seats gone · paid too late for today's van. */
    refundReason?: "late_paid" | "too_late_today";
    /** R-22: a second Checkout Session was paid for an already-paid booking — ops must refund it. */
    duplicateCharges?: { chargeId: string; method: "card" | "promptpay"; at: string }[];
    refund?: BookingRefund;
  };
  guaranteeCaseId?: string;
  /** A SEATOO Host confirmed the return boat with the guest (P-18). Cleared if the guest changes the boat. */
  returnConfirmed?: { at: string; by: string };
  /** The day-before reminder (P-18): sent once; `sent: false` means WhatsApp didn't go out and the Host should call. */
  returnReminder?: { at: string; sent: boolean; template: "return_pickup_24h" | "return_boat_choose" };
  /** Host/driver check-ins along the route (P-12). Set once per point; repeat calls are no-ops. */
  checkIn?: Partial<Record<CheckInPoint, { at: string; by: string }>>;
  /** Auto-Dispatch assignment at HDY Gate 4 (v8.0). */
  dispatch?: DispatchAssignment;
  /** Route Telemetry timestamps for Dynamic Cutoff Engine (v8.0). */
  telemetry?: RouteTelemetry;
  /** Automated notification state (v8.0). */
  automation?: AutomationState;
}

/** The return reminder goes out this many hours before the return day starts (Bangkok), once a day by cron (P-18). */
export const RETURN_REMINDER_HOURS = 24;

/** Arrival Sync service level: the resort front desk is told about this many minutes before guests arrive (P-23). */
export const ARRIVAL_SYNC_MINUTES = 15;

/** Statuses that still have a return leg to run: paid, before or after the guest reached the island. */
export const RETURN_LEG_STATUSES: ConciergeStatus[] = ["confirmed", "completed"];

/** A refund made by ops through Stripe (P-20). `pending` while the request to Stripe is in flight. */
export interface BookingRefund {
  status: "pending" | "done";
  amountThb: number;
  reason?: string;
  by: string;
  requestedAt: string;
  refundedAt?: string;
  /** Stripe refund id (`re_…`), or `local_…` in sandbox. */
  refundId?: string;
  provider: "stripe" | "local";
}

export type CheckInPoint = "airport" | "pier" | "beach";
export const CHECK_IN_POINTS: CheckInPoint[] = ["airport", "pier", "beach"];

/** Guest-safe refund summary (shows full or partial refund status without internal ops notes). */
export interface PublicBookingRefund {
  status: "pending" | "done";
  amountThb: number;
  refundedAt?: string;
}

/**
 * The booking shape guests receive from the API (P-9): no internal cost/commission
 * figures, ID numbers masked, no charge ids, guest-safe dispatch & refund summary.
 */
export type PublicBooking = Omit<ConciergeBooking, "quote" | "payment" | "dispatch" | "automation"> & {
  quote: Omit<ConciergeQuote, "estimatedCost" | "estimatedContribution" | "resortCommission">;
  /** `refundDue` (R-22): money we must give back (paid after the hold lapsed, or paid twice) — tell the guest it is coming. */
  payment?: {
    method: "card" | "promptpay";
    paidAt?: string;
    refund?: PublicBookingRefund;
    refundDue?: boolean;
    /** A2: `duplicate` = paid twice, trip still on · `late_paid` / `too_late_today` = trip cancelled, full refund. */
    refundReason?: "duplicate" | "late_paid" | "too_late_today";
    /** A2: what we will pay back, THB. */
    refundDueThb?: number;
  };
  /** A2: seconds left to pay, from the server clock (don't trust the phone's clock). */
  holdSecondsLeft?: number;
  dispatch?: PublicDispatch;
};
