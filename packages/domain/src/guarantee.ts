/**
 * Seamless Arrival Guarantee (C-4) — case model and rules. Pure TypeScript.
 *
 * In-kind service only (not insurance, no cash):
 *  - eligible flight delayed past the boat → rebook next van/boat, or
 *    next-morning boat + 1 night partner room near the pier (≤ OVERNIGHT_CAP_PER_ROOM)
 *  - force majeure (sailings suspended) → free rebooking, guest pays accommodation
 */
import { toMin } from "./clock";
import { CUTOFF_CONFIG, hardDeadline } from "./concierge";

export const OVERNIGHT_CAP_PER_ROOM = 1500;

export type GuaranteeStatus = "on_track" | "at_risk" | "rebooked" | "overnight_provided" | "force_majeure" | "resolved";

export type GuaranteeCause = "flight_delay" | "force_majeure";

export interface GuaranteeCase {
  id: string;
  bookingCode: string;
  cause: GuaranteeCause;
  status: GuaranteeStatus;
  openedAt: string;
  updatedAt: string;
  flightCode: string;
  scheduledArrival: string;
  revisedArrival?: string;
  originalBoat: string;
  newBoat?: string;
  newBoatDate?: string;
  /** Only for overnight_provided; must not exceed OVERNIGHT_CAP_PER_ROOM × rooms. */
  overnight?: { partnerName: string; rooms: number; costPerRoom: number };
  /** Cost SEATOO actually absorbed (for contribution tracking). */
  costAbsorbed: number;
  /** True when the boat operator rolled the guest to the next boat at 0 THB fee (v8.0 Zero-Fee Rollover). */
  zeroFeeRollover?: boolean;
  notes: { at: string; by: string; text: string }[];
}

const TRANSITIONS: Record<GuaranteeStatus, GuaranteeStatus[]> = {
  on_track: ["at_risk", "force_majeure", "resolved"],
  at_risk: ["on_track", "rebooked", "overnight_provided", "force_majeure", "resolved"],
  rebooked: ["overnight_provided", "resolved"],
  overnight_provided: ["resolved"],
  force_majeure: ["rebooked", "resolved"],
  resolved: [],
};

export function canTransition(from: GuaranteeStatus, to: GuaranteeStatus) {
  return TRANSITIONS[from].includes(to);
}

export function allowedNextStatuses(from: GuaranteeStatus) {
  return TRANSITIONS[from];
}

export function overnightWithinCap(costPerRoom: number) {
  return costPerRoom >= 0 && costPerRoom <= OVERNIGHT_CAP_PER_ROOM;
}

/** Guest pays accommodation under force majeure; SEATOO absorbs it only for flight-delay cases. */
export function seatooPaysAccommodation(cause: GuaranteeCause) {
  return cause === "flight_delay";
}

export type DelayVerdict = "on_track" | "at_risk" | "missed";

/**
 * Classify a live (revised) arrival against the booked boat.
 * - on_track: lands within the cutoff (buffer untouched)
 * - at_risk: eats into the delay buffer but can still make the boat
 * - missed: lands after the hard deadline → rebook / overnight
 */
export function evaluateDelay(boatTime: string, cutoff: string, revisedArrival: string, cfg = CUTOFF_CONFIG): DelayVerdict {
  const a = toMin(revisedArrival);
  if (a <= toMin(cutoff)) return "on_track";
  if (a <= toMin(hardDeadline(boatTime, cfg))) return "at_risk";
  return "missed";
}
