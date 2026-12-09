import { describe, expect, it } from "vitest";

/** Simulates every partner signed (GL-2), so the cart machinery can be tested before launch. */
const SIGNED = { isBookable: () => true };
import { buildVouchersForOrder, evaluateCart, type MarketplaceOrder } from "./orders";
import { buildMarketplaceManifestCsv, buildPayoutLedger, evaluateRequestSlaAlerts } from "./settlement";

function sampleOrder(overrides?: Partial<MarketplaceOrder>): MarketplaceOrder {
  const evalRes = evaluateCart(
    [
      { itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-20", pax: 2 },
      { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-21", pax: 2 },
    ],
    SIGNED,
  );
  const vouchers = buildVouchersForOrder("SO-FIN001", evalRes.lines);
  vouchers[0].status = "redeemed";
  vouchers[0].redeemedBy = "Pier Host";
  vouchers[1].magicToken = "op_tok_123";
  return {
    code: "SO-FIN001",
    status: "confirmed",
    createdAt: "2026-12-19T08:00:00.000Z",
    updatedAt: "2026-12-19T08:05:00.000Z",
    paidAt: "2026-12-19T08:05:00.000Z",
    contact: { name: "Nattapol Guest", phone: "0812345678", email: "guest@seatoo.co" },
    passengers: [{ fullName: "Nattapol Guest", idNumber: "1100200300400", nationality: "TH" }],
    items: evalRes.lines,
    vouchers,
    pricing: {
      subtotalThb: evalRes.subtotalThb,
      bundleDiscountRate: evalRes.bundleDiscountRate,
      bundleDiscountThb: evalRes.bundleDiscountThb,
      totalThb: evalRes.totalThb,
    },
    parkPassDedup: evalRes.parkPassDedup,
    conflicts: [],
    confirmationMode: "instant",
    payment: { method: "promptpay", provider: "sandbox", paidAt: "2026-12-19T08:05:00.000Z" },
    ...overrides,
  };
}

describe("Settlement Ledger, Request SLA & Manifest Export (v10.1 Phase 3)", () => {
  it("calculates Gross, Stripe Fee, Operator Net, WHT 3%, SEATOO Margin and Escrow T+1 splits", () => {
    const order = sampleOrder({ whiteLabelResort: "idyllic-concept" });
    const ledger = buildPayoutLedger([order]);

    expect(ledger.rows).toHaveLength(2);
    expect(ledger.rows[0].escrowStatus).toBe("ready_for_payout");
    expect(ledger.rows[1].escrowStatus).toBe("escrow_locked");
    expect(ledger.totals.redeemedCount).toBe(1);
    expect(ledger.totals.pendingRedeemCount).toBe(1);
    expect(ledger.totals.wht3Thb).toBeGreaterThan(0);
    expect(ledger.totals.affiliateCommissionThb).toBeGreaterThan(0);
    expect(ledger.totals.readyForPayoutThb).toBe(ledger.rows[0].operatorNetPayoutThb);
    expect(ledger.totals.escrowLockedThb).toBe(ledger.rows[1].operatorNetPayoutThb);
    expect(ledger.totals.seatooNetMarginThb).toBeGreaterThan(0);
  });

  it("escalates unacknowledged vouchers at 15 min (reminder) and 30 min (ops alert)", () => {
    const order = sampleOrder();
    const paidAt = Date.parse(order.paidAt!);

    expect(evaluateRequestSlaAlerts([order], paidAt + 10 * 60_000)).toHaveLength(0);

    const warn15 = evaluateRequestSlaAlerts([order], paidAt + 18 * 60_000);
    expect(warn15).toHaveLength(1);
    expect(warn15[0].level).toBe("reminder_15m");

    const esc30 = evaluateRequestSlaAlerts([order], paidAt + 35 * 60_000);
    expect(esc30).toHaveLength(1);
    expect(esc30[0].level).toBe("ops_escalated_30m");
    expect(esc30[0].magicToken).toBe("op_tok_123");
  });

  it("exports TAT & Marine Dept Manifest CSV with UTF-8 BOM and passenger IDs", () => {
    const csv = buildMarketplaceManifestCsv([sampleOrder()]);
    expect(csv.startsWith("\uFEFFOrderCode,VoucherCode")).toBe(true);
    expect(csv).toContain("SO-FIN001-TR1");
    expect(csv).toContain("1100200300400");
  });
});
