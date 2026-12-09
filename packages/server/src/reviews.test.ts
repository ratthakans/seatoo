import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

// Own throwaway DB — never write test data into the local dev DB.
process.env.SEATOO_DB_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "seatoo-reviews-"));
const { createOrder, markOrderPaid } = await import("./orders");
const { buildResortIcalFeed, listReviewsForItem, submitVerifiedReview } = await import("./reviews");

/** Simulates signed partners and points redemption switched on (GL-2/GL-3), to test the machinery before launch. */
const SIGNED = { isBookable: () => true, pointsRedemption: true };

describe("Verified Post-Trip Reviews & iCal Sync Feed (v10.1 Phase 4)", () => {
  it("submits verified review once per voucher (+100 pts) and exports valid RFC 5545 iCal feed", async () => {
    const created = await createOrder(
      {
        items: [
          { itemSlug: "stay-idyllic-concept", optionId: "beachfront-stay", date: "2026-12-22", pax: 2 },
          { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-23", pax: 2 },
        ],
        contact: { name: "Nattapol Guest", phone: "0812345678" },
      },
      SIGNED,
    );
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

  it("GL-1: catalog ratings come only from verified reviews, and only from 5 reviews up", async () => {
    const { withVerifiedRatings } = await import("./reviews");
    const { findCatalogItem } = await import("@seatoo/domain/marketplace");
    const { mutateDb } = await import("./db");
    const item = findCatalogItem("lipe-sunset-longtail-charter")!;
    const add = (n: number, rating: 1 | 2 | 3 | 4 | 5) =>
      mutateDb((db) => {
        for (let i = 0; i < n; i++)
          db.reviews.push({
            id: `t-${rating}-${i}-${Math.random()}`,
            orderCode: "SO-TEST",
            voucherCode: `V-${rating}-${i}-${Math.random()}`,
            itemSlug: item.slug,
            authorFirstName: "T",
            rating,
            comment: "ok",
            createdAt: new Date().toISOString(),
            verified: true,
            bonusPointsAwarded: 0,
          });
      });
    await add(4, 5);
    expect((await withVerifiedRatings([item]))[0].rating).toBeUndefined();
    await add(1, 3);
    const [rated] = await withVerifiedRatings([item]);
    expect(rated.reviews).toBe(5);
    expect(rated.rating).toBe(4.6);
  });
});
