/**
 * Full Concierge quote with SEATOO's cost model (S-8: server only — never ship to the browser).
 */
import { CONCIERGE, clampPax, type BookingSource, type ConciergeQuote } from "@seatoo/domain/concierge";
import type { PassengerManifestEntry } from "@seatoo/domain/types";

/** Variable cost model per passenger (deck Slide 7, base case). Used for contribution estimates only. */
export const CONCIERGE_COSTS = {
  cogsPerPax: 1850,
  delayContingencyPerPax: 50,
  otherVariablePerPax: 25,
  /** Card fee estimate (3.65% + 7% VAT on the fee) — check against the Stripe Thailand rate on the account. */
  paymentFeeRate: 0.0365 * 1.07,
} as const;

export function quoteConcierge(
  pax: number,
  source: BookingSource,
  passengers?: Pick<PassengerManifestEntry, "nationality">[],
): ConciergeQuote {
  const n = clampPax(pax);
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
