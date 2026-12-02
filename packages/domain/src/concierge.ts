/**
 * SEATOO Concierge — the single v7.1 product:
 * HDY airport → Pak Bara pier → Koh Lipe, round trip, per person.
 *
 * Pure TypeScript: shared by the web app and the future SEATOO App.
 * All money is in THB.
 */
import { BOAT_SLOTS, FLIGHTS } from "./catalog";
import { toMin, toTime } from "./engine";
import type { LText, PassengerManifestEntry } from "./types";

// ---------------------------------------------------------------------------
// Product & pricing (C-1)
// ---------------------------------------------------------------------------

export const CONCIERGE = {
  id: "hdy-lipe-roundtrip",
  name: { th: "SEATOO Concierge หาดใหญ่ (HDY) → เกาะหลีเป๊ะ ไป–กลับ", en: "SEATOO Concierge HDY → Koh Lipe, round trip" } as LText,
  pricePerPerson: 3400,
  priceUsdDisplay: 99,
  /** Commission paid to the referring resort, as a share of the booking total. */
  resortCommissionRate: 0.1,
  maxPaxPerBooking: 6,
  /** Included in the price: van, speedboat, beach longtail, pier fee, luggage, SEATOO Host. */
  included: [
    { th: "รถตู้ สนามบินหาดใหญ่ ↔ ท่าเรือปากบารา", en: "Van HDY airport ↔ Pak Bara pier" },
    { th: "สปีดโบ๊ท ปากบารา ↔ เกาะหลีเป๊ะ", en: "Speedboat Pak Bara ↔ Koh Lipe" },
    { th: "เรือหางยาวส่งหน้าหาด + ค่าท่าเรือ + กระเป๋า", en: "Beach longtail, pier fee and luggage" },
    { th: "SEATOO Host ดูแลทุกจุดเปลี่ยนถ่าย", en: "SEATOO Host at every hand-off" },
    { th: "Seamless Arrival Guarantee", en: "Seamless Arrival Guarantee" },
  ] as LText[],
  /** Not included: paid on site (government fee, shown up front). */
  parkFeeIntlOnSite: 200,
  parkFeeThaiOnSite: 40,
} as const;

/** Variable cost model per passenger (deck Slide 7, base case). Used for contribution estimates only. */
export const CONCIERGE_COSTS = {
  cogsPerPax: 1850,
  delayContingencyPerPax: 50,
  otherVariablePerPax: 25,
  /** Omise card fee 3.65% + 7% VAT on the fee. */
  paymentFeeRate: 0.0365 * 1.07,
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

export function quoteConcierge(
  pax: number,
  source: BookingSource,
  passengers?: Pick<PassengerManifestEntry, "nationality">[],
): ConciergeQuote {
  const n = Math.max(1, Math.min(CONCIERGE.maxPaxPerBooking, Math.floor(pax)));
  const total = CONCIERGE.pricePerPerson * n;
  const resortCommission = source.type === "resort" ? Math.round(total * CONCIERGE.resortCommissionRate) : 0;
  const thai = passengers ? passengers.slice(0, n).filter((p) => p.nationality === "TH").length : 0;
  const parkFeeDueOnSite = thai * CONCIERGE.parkFeeThaiOnSite + (n - thai) * CONCIERGE.parkFeeIntlOnSite;
  const c = CONCIERGE_COSTS;
  const variable = (c.cogsPerPax + c.delayContingencyPerPax + c.otherVariablePerPax) * n;
  const paymentFee = Math.round(total * c.paymentFeeRate * 100) / 100;
  const estimatedCost = Math.round((variable + paymentFee + resortCommission) * 100) / 100;
  return {
    productId: CONCIERGE.id,
    pax: n,
    pricePerPerson: CONCIERGE.pricePerPerson,
    total,
    resortCommission,
    parkFeeDueOnSite,
    estimatedCost,
    estimatedContribution: Math.round((total - estimatedCost) * 100) / 100,
  };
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

export function connectionCutoff(boatTime: string, cfg = CUTOFF_CONFIG): string {
  return toTime(toMin(boatTime) - cfg.checkinCloseBeforeBoatMin - cfg.baggageMin - cfg.vanMin - cfg.delayBufferMin);
}

/** Latest time the guest can actually be at the gate-out and still make the boat (cutoff + buffer). */
export function hardDeadline(boatTime: string, cfg = CUTOFF_CONFIG): string {
  return toTime(toMin(boatTime) - cfg.checkinCloseBeforeBoatMin - cfg.baggageMin - cfg.vanMin);
}

export function guaranteedBoats(cfg = CUTOFF_CONFIG): string[] {
  const last = toMin(cfg.lastGuaranteedBoat);
  return Array.from(new Set(BOAT_SLOTS.map((s) => s.time)))
    .filter((t) => toMin(t) <= last)
    .sort((a, b) => toMin(a) - toMin(b));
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

export interface ConciergeBooking {
  code: string;
  productId: string;
  userId?: string;
  createdAt: string;
  status: ConciergeStatus;
  source: BookingSource;
  contact: { name: string; phone: string; email?: string; whatsapp?: string };
  passengers: PassengerManifestEntry[];
  pdpaAcceptedAt: string;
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
  cancelReason?: "payment_timeout" | "ops";
  payment?: {
    method: "card" | "promptpay";
    chargeId?: string;
    paidAt?: string;
    /** Money arrived after the hold expired and the flight was already full: ops must refund. */
    lateRefundRequired?: boolean;
  };
  guaranteeCaseId?: string;
  /** Host check-ins along the route (P-12). Set once per point; repeat calls are no-ops. */
  checkIn?: Partial<Record<CheckInPoint, { at: string; by: string }>>;
}

export type CheckInPoint = "airport" | "pier" | "beach";
export const CHECK_IN_POINTS: CheckInPoint[] = ["airport", "pier", "beach"];

/**
 * The booking shape guests receive from the API (P-9): no internal cost/commission
 * figures, ID numbers masked, no charge ids.
 */
export type PublicBooking = Omit<ConciergeBooking, "quote" | "payment"> & {
  quote: Omit<ConciergeQuote, "estimatedCost" | "estimatedContribution" | "resortCommission">;
  payment?: { method: "card" | "promptpay"; paidAt?: string };
};
