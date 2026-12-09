/**
 * SEATOO v10.1 Phase 4 — SEATOO Points Loyalty & Verified Post-Trip Reviews (Domain Layer).
 * - Earn: 10 SEATOO Points per ฿100 spent (10 pts = ฿1 cashback value)
 * - Review Bonus: +100 SEATOO Points per verified post-trip review
 * - Redeem: 10 points = ฿1 discount, capped at 10% of order subtotal (protects net margins)
 */
export const POINTS_PER_100_THB = 10;
export const POINTS_PER_THB_REDEEM = 10;
export const REVIEW_BONUS_POINTS = 100;
export const MAX_POINTS_DISCOUNT_RATIO = 0.1;
/**
 * GL-3 (owner 2026-12-09): redeeming points is off until Gate 2 proves margin ≥ 800฿/guest. Guests still earn points.
 * The server ignores `redeemPoints` while this is false.
 */
export const POINTS_REDEMPTION_ENABLED = false;

export interface VerifiedReview {
  id: string;
  orderCode: string;
  voucherCode: string;
  itemSlug: string;
  authorFirstName: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createdAt: string;
  verified: true;
  bonusPointsAwarded: number;
}

export function calculatePointsEarned(totalThb: number): number {
  if (!Number.isFinite(totalThb) || totalThb <= 0) return 0;
  return Math.floor(totalThb / 100) * POINTS_PER_100_THB;
}

/**
 * Computes safe points redemption capped by both user balance and 10% of order total.
 */
export function calculatePointsRedemption(
  requestedPoints: number,
  availablePoints: number,
  orderTotalThb: number,
): { pointsUsed: number; discountThb: number } {
  const avail = Math.max(0, Math.floor(availablePoints || 0));
  const req = Math.max(0, Math.floor(requestedPoints || 0));
  const maxDiscountThb = Math.floor(Math.max(0, orderTotalThb) * MAX_POINTS_DISCOUNT_RATIO);
  const maxPointsByCap = maxDiscountThb * POINTS_PER_THB_REDEEM;
  const usable = Math.min(req, avail, maxPointsByCap);
  const discountThb = Math.floor(usable / POINTS_PER_THB_REDEEM);
  const pointsUsed = discountThb * POINTS_PER_THB_REDEEM;
  return { pointsUsed, discountThb };
}
