import { describe, expect, it } from "vitest";
import { createOrder, markOrderPaid } from "./orders";
import { buildResortIcalFeed, listReviewsForItem, submitVerifiedReview } from "./reviews";

describe("Verified Post-Trip Reviews & iCal Sync Feed (v10.1 Phase 4)", () => {
  it("submits verified review once per voucher (+100 pts) and exports valid RFC 5545 iCal feed", async () => {
    const created = await createOrder({
      items: [
        { itemSlug: "stay-idyllic-concept", optionId: "beachfront-stay", date: "2026-12-22", pax: 2 },
        { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-23", pax: 2 },
      ],
      contact: { name: "Nattapol Guest", phone: "0812345678" },
    });
    expect(created.ok).toBe(true);
    if (!created.ok) return;

    const paid = await markOrderPaid(created.order.code, "promptpay");
    expect(paid?.pointsEarned).toBeGreaterThan(0);

    const snorkelVoucher = paid!.vouchers.find((v) => v.itemSlug === "lipe-4-island-inner-snorkel")!;
    const rev1 = await submitVerifiedReview({
      orderCode: created.order.code,
      voucherCode: snorkelVoucher.voucherCode,
      rating: 5,
      comment: "Crystal clear water at Jabang and super friendly captain!",
    });
    expect(rev1.ok).toBe(true);
    if (rev1.ok) {
      expect(rev1.bonusPointsAwarded).toBe(100);
      expect(rev1.review.authorFirstName).toBe("Nattapol");
    }

    // Duplicate review blocked
    const dup = await submitVerifiedReview({
      orderCode: created.order.code,
      voucherCode: snorkelVoucher.voucherCode,
      rating: 5,
      comment: "Duplicate attempt",
    });
    expect(dup.ok).toBe(false);

    const listed = await listReviewsForItem("lipe-4-island-inner-snorkel");
    expect(listed.some((r) => r.voucherCode === snorkelVoucher.voucherCode)).toBe(true);

    // Valid iCal feed for Idyllic Concept Resort
    const ics = await buildResortIcalFeed("idyllic-concept");
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("DTSTART;VALUE=DATE:20261222");
    expect(ics).toContain("DTEND;VALUE=DATE:20261224");
    expect(ics).toContain("END:VCALENDAR");
  });
});
