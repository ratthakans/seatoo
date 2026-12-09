import { describe, expect, it } from "vitest";

/** Simulates every partner signed (GL-2), so the cart machinery can be tested before launch. */
const SIGNED = { isBookable: () => true };
import { buildVouchersForOrder, evaluateCart, getNextBriefingVoucher, PARK_FEE_INTL_THB, PARK_FEE_THAI_THB } from "./orders";

describe("Unified Trip Cart & Order Domain Rules (v10.1 Phase 2)", () => {
  it("applies 5% bundle discount for 2 pillars and 8% for all 3 pillars", () => {
    const twoPillars = evaluateCart(
      [
        { itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-10", pax: 2 },
        { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-11", pax: 2 },
      ],
      SIGNED,
    );
    expect(twoPillars.pillars).toEqual(["transfer", "activity"]);
    expect(twoPillars.bundleDiscountRate).toBe(0.05);
    expect(twoPillars.subtotalThb).toBe(3400 * 2 + 2800);
    // GL-3: discount only on partner items (snorkel 2,800), never on the 3,400/pax core transfer
    expect(twoPillars.bundleDiscountThb).toBe(Math.round((2800 * 0.05) / 10) * 10);
    expect(twoPillars.totalThb).toBe(twoPillars.subtotalThb - twoPillars.bundleDiscountThb);

    const threePillars = evaluateCart(
      [
        { itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-10", pax: 2 },
        { itemSlug: "stay-idyllic-concept", optionId: "beachfront-stay", date: "2026-12-10", pax: 2 },
        { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-11", pax: 2 },
      ],
      SIGNED,
    );
    expect(threePillars.pillars).toHaveLength(3);
    expect(threePillars.bundleDiscountRate).toBe(0.08);
    expect(threePillars.bundleDiscountThb).toBeGreaterThan(0);
    expect(threePillars.totalThb).toBe(threePillars.subtotalThb - threePillars.bundleDiscountThb);
  });

  it("deduplicates Tarutao 5-day National Park Pass across transfer + snorkel trips", () => {
    const res = evaluateCart(
      [
        { itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-10", pax: 2 },
        { itemSlug: "lipe-4-island-inner-snorkel", optionId: "join-in", date: "2026-12-11", pax: 2 },
        { itemSlug: "lipe-outer-islands-snorkel", optionId: "join-in", date: "2026-12-12", pax: 2 },
      ],
      SIGNED,
    );
    expect(res.parkPassDedup.applies).toBe(true);
    expect(res.parkPassDedup.coveredItemCount).toBe(3);
    expect(res.parkPassDedup.savedIntlPerPax).toBe(2 * PARK_FEE_INTL_THB);
    expect(res.parkPassDedup.savedThaiPerPax).toBe(2 * PARK_FEE_THAI_THB);
    expect(res.parkPassDedup.validUntil).toBe("2026-12-14");
  });

  it("detects arrival-day morning activity conflict and same-day overlapping activities", () => {
    const arrivalConflict = evaluateCart(
      [
        { itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-10", pax: 2 },
        { itemSlug: "lipe-4-island-inner-snorkel", optionId: "join-in", date: "2026-12-10", pax: 2 },
      ],
      SIGNED,
    );
    expect(arrivalConflict.conflicts).toHaveLength(1);
    expect(arrivalConflict.conflicts[0].code).toBe("arrival_activity_conflict");
    expect(arrivalConflict.conflicts[0].suggestedDate).toBe("2026-12-11");

    const sameDayOverlap = evaluateCart(
      [
        { itemSlug: "lipe-4-island-inner-snorkel", optionId: "join-in", date: "2026-12-12", pax: 2 },
        { itemSlug: "lipe-outer-islands-snorkel", optionId: "join-in", date: "2026-12-12", pax: 2 },
      ],
      SIGNED,
    );
    expect(sameDayOverlap.conflicts).toHaveLength(1);
    expect(sameDayOverlap.conflicts[0].code).toBe("same_day_activities");
    expect(sameDayOverlap.conflicts[0].suggestedDate).toBe("2026-12-13");
  });

  it("generates color-coded QR vouchers (Navy=Transfer, Teal=Activity, Sand=Stay) with Tomorrow's Briefing", () => {
    const evalRes = evaluateCart(
      [
        { itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-10", pax: 2 },
        { itemSlug: "stay-idyllic-concept", optionId: "beachfront-stay", date: "2026-12-10", pax: 2 },
        { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-longtail", date: "2026-12-11", pax: 2 },
      ],
      SIGNED,
    );
    const vouchers = buildVouchersForOrder("SO-TEST99", evalRes.lines);
    expect(vouchers).toHaveLength(3);
    expect(vouchers[0].color).toBe("navy");
    expect(vouchers[0].voucherCode).toBe("SO-TEST99-TR1");
    expect(vouchers[1].color).toBe("sand");
    expect(vouchers[1].voucherCode).toBe("SO-TEST99-ST2");
    expect(vouchers[2].color).toBe("teal");
    expect(vouchers[2].voucherCode).toBe("SO-TEST99-AC3");
    expect(vouchers[2].briefing.checklist.length).toBeGreaterThanOrEqual(3);

    const next = getNextBriefingVoucher(
      {
        code: "SO-TEST99",
        status: "confirmed",
        createdAt: "2026-12-09T10:00:00Z",
        updatedAt: "2026-12-09T10:00:00Z",
        contact: { name: "Test Guest", phone: "0812345678" },
        passengers: [],
        items: evalRes.lines,
        vouchers,
        pricing: {
          subtotalThb: evalRes.subtotalThb,
          bundleDiscountRate: evalRes.bundleDiscountRate,
          bundleDiscountThb: evalRes.bundleDiscountThb,
          totalThb: evalRes.totalThb,
        },
        parkPassDedup: evalRes.parkPassDedup,
        conflicts: evalRes.conflicts,
        confirmationMode: evalRes.confirmationMode,
      },
      "2026-12-11",
    );
    expect(next?.voucherCode).toBe("SO-TEST99-AC3");
  });

  it("GL-2: only signed items can be paid for — everything else is left out and listed", () => {
    const res = evaluateCart([
      { itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-10", pax: 2 },
      { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-11", pax: 2 },
      { itemSlug: "stay-idyllic-concept", optionId: "beachfront-stay", date: "2026-12-10", pax: 2 },
    ]);
    expect(res.lines.map((l) => l.itemSlug)).toEqual(["hdy-lipe-roundtrip"]);
    expect(res.notBookable).toEqual(["lipe-4-island-inner-snorkel", "stay-idyllic-concept"]);
    expect(res.bundleDiscountThb).toBe(0);
    expect(res.totalThb).toBe(3400 * 2);
  });
});
