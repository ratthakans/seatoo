import { describe, expect, it } from "vitest";
import { createOrder, getOrder, markOrderPaid, rescheduleOrderVoucher } from "./orders";

describe("Marketplace Orders server store (v10.1 Phase 2)", () => {
  it("creates a multi-item order with bundle discount, confirms payment and issues color-coded vouchers", async () => {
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

    const loaded = await getOrder(res.order.code);
    expect(loaded?.vouchers[2].voucherCode).toBe(`${res.order.code}-AC3`);

    const rescheduled = await rescheduleOrderVoucher(res.order.code, `${res.order.code}-AC3`, "2026-12-17");
    expect(rescheduled.ok).toBe(true);
    if (rescheduled.ok) {
      expect(rescheduled.order.vouchers[2].date).toBe("2026-12-17");
    }
  });
});
