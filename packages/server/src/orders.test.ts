import { describe, expect, it } from "vitest";
import {
  createOrder,
  getOperatorMagicRun,
  getOpsMarketplaceDashboard,
  getOrder,
  markOrderPaid,
  redeemVoucher,
  rescheduleOrderVoucher,
  updateOperatorMagicRun,
} from "./orders";

describe("Marketplace Orders server store (v10.1 Phase 2 & 3)", () => {
  it("creates a multi-item order, redeems vouchers via QR & Magic Link, and settles payouts ledger", async () => {
    const res = await createOrder({
      items: [
        { itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-15", pax: 2 },
        { itemSlug: "stay-idyllic-concept", optionId: "beachfront-stay", date: "2026-12-15", pax: 2 },
        { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-16", pax: 2 },
      ],
      contact: { name: "Nattapol Guest", phone: "0812345678", email: "guest@seatoo.co" },
      passengers: [{ fullName: "Nattapol Guest", idNumber: "AA1234567", nationality: "TH" }],
    });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.order.code).toMatch(/^SO-/);
    expect(res.order.status).toBe("pending_payment");
    expect(res.order.pricing.bundleDiscountRate).toBe(0.08);
    expect(res.order.parkPassDedup.applies).toBe(true);
    expect(res.order.vouchers).toHaveLength(0);

    const paid = await markOrderPaid(res.order.code, "promptpay");
    expect(paid?.status).toBe("confirmed");
    expect(paid?.vouchers).toHaveLength(3);
    expect(paid?.vouchers.map((v) => v.color)).toEqual(["navy", "sand", "teal"]);
    expect(paid?.vouchers[2].magicToken).toMatch(/^op_/);

    const loaded = await getOrder(res.order.code);
    expect(loaded?.vouchers[2].voucherCode).toBe(`${res.order.code}-AC3`);

    const rescheduled = await rescheduleOrderVoucher(res.order.code, `${res.order.code}-AC3`, "2026-12-17");
    expect(rescheduled.ok).toBe(true);
    if (rescheduled.ok) {
      expect(rescheduled.order.vouchers[2].date).toBe("2026-12-17");
    }

    // Partner App QR redemption on Transfer voucher (idempotent)
    const r1 = await redeemVoucher(`${res.order.code}-TR1`, "Pak Bara Host");
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      expect(r1.alreadyRedeemed).toBe(false);
      expect(r1.voucher.status).toBe("redeemed");
    }
    const r2 = await redeemVoucher(`${res.order.code}-TR1`, "Pak Bara Host");
    expect(r2.ok && r2.alreadyRedeemed).toBe(true);

    // Local Captain LINE Magic Link 1-tap flow on Activity voucher (PDPA-minimized)
    const tok = paid!.vouchers[2].magicToken!;
    const magicView = await getOperatorMagicRun(tok);
    expect(magicView?.guestFirstName).toBe("Nattapol");
    const accepted = await updateOperatorMagicRun(tok, "accept");
    expect(accepted.ok && accepted.run.operatorStatus === "accepted").toBe(true);
    const done = await updateOperatorMagicRun(tok, "redeem");
    expect(done.ok && done.run.status === "redeemed").toBe(true);

    // Backoffice Financial Ledger reflects 2 redeemed (ready T+1) + 1 locked
    const dash = await getOpsMarketplaceDashboard();
    const orderRows = dash.ledger.rows.filter((x) => x.orderCode === res.order.code);
    expect(orderRows.filter((x) => x.escrowStatus === "ready_for_payout")).toHaveLength(2);
    expect(orderRows.filter((x) => x.escrowStatus === "escrow_locked")).toHaveLength(1);
  });
});
