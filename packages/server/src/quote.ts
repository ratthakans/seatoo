/**
 * Full Concierge quote with SEATOO's Master Edition v8.0 cost model (S-8: server only).
 *
 * Active payment provider: Stripe Checkout Thailand (S-10/S-11).
 * Rates reflect actual Stripe Thailand pricing (PromptPay 1.65%+VAT vs Card 3.65%+10฿ / Intl 4.75%+10฿+FX)
 * so Backoffice Unit Economics and Validation Gate metrics reflect real net contribution.
 */
import { CONCIERGE, clampPax, type BookingSource, type ConciergeQuote } from "@seatoo/domain/concierge";
import type { PassengerManifestEntry } from "@seatoo/domain/types";

export const CONCIERGE_COSTS = {
  /** Van + Speedboat + 50 THB cashless pontoon longtail + 1 Lean Pier Host. */
  cogsPerPax: 1850,
  /** Delay contingency reserve (Zero-Fee Rollover + partner room cover). */
  delayContingencyPerPax: 50,
  /** Auto-Ops API stack (Flight API + WhatsApp Cloud API + LINE OA). */
  otherVariablePerPax: 25,
  /** Active payment provider. */
  paymentProvider: "stripe" as const,
  /** Stripe Thailand domestic/blended card estimate (3.65% + 10 THB, +7% VAT). */
  stripeCardRate: 0.0365,
  stripeCardFixedThb: 10,
  /** Stripe Thailand international card + FX estimate (~4.75% + 10 THB + 2% FX = ~239.50 THB on 3,400 THB). */
  stripeIntlCardRate: 0.0675,
  /** Stripe Thailand PromptPay rate (1.65% + 7% VAT). */
  stripePromptPayRate: 0.0165,
  vatRate: 0.07,
} as const;

/** Estimate Stripe Checkout processing fee in THB (including 7% VAT on the fee). */
export function estimateStripeFee(totalThb: number, method: "card" | "promptpay" = "card", international = true): number {
  const c = CONCIERGE_COSTS;
  const raw =
    method === "promptpay"
      ? totalThb * c.stripePromptPayRate
      : totalThb * (international ? c.stripeIntlCardRate : c.stripeCardRate) + c.stripeCardFixedThb;
  return Math.round(raw * (1 + c.vatRate) * 100) / 100;
}

export function quoteConcierge(
  pax: number,
  source: BookingSource,
  passengers?: Pick<PassengerManifestEntry, "nationality">[],
  paymentMethod: "card" | "promptpay" = "card",
): ConciergeQuote {
  const n = clampPax(pax);
  const total = CONCIERGE.pricePerPerson * n;
  const resortCommission = source.type === "resort" ? Math.round(total * CONCIERGE.resortCommissionRate) : 0;
  const thai = passengers ? passengers.slice(0, n).filter((p) => p.nationality === "TH").length : 0;
  const parkFeeDueOnSite = thai * CONCIERGE.parkFeeThaiOnSite + (n - thai) * CONCIERGE.parkFeeIntlOnSite;
  const international = !passengers || thai < n;
  const c = CONCIERGE_COSTS;
  const variable = (c.cogsPerPax + c.delayContingencyPerPax + c.otherVariablePerPax) * n;
  const paymentFee = estimateStripeFee(total, paymentMethod, international);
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
