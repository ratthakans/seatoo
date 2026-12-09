import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";

process.env.SEATOO_DB_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "seatoo-orders-"));
const { mutateDb, resetDbCacheForTests } = await import("./db");

/** Simulates signed partners and points redemption switched on (GL-2/GL-3), to test the machinery before launch. */
const SIGNED = { isBookable: () => true, pointsRedemption: true };
const {
  createOrder,
  getOperatorMagicRun,
  getOpsMarketplaceDashboard,
  getOrder,
  markOrderPaid,
  redactOrderForGuest,
  redeemVoucher,
  rescheduleOrderVoucher,
  updateOperatorMagicRun,
} = await import("./orders");

describe("Marketplace Orders server store (v10.1 Phase 2 & 3)", () => {
  beforeEach(() => {
    fs.rmSync(path.join(process.env.SEATOO_DB_DIR!, "seatoo-db.json"), { force: true });
    resetDbCacheForTests();
  });
  it("creates a multi-item order, redeems vouchers via QR & Magic Link, and settles payouts ledger", async () => {
    const res = await createOrder(
      {
        items: [
          { itemSlug: "stay-idyllic-concept", optionId: "beachfront-stay", date: "2026-12-15", pax: 2 },
          { itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-16", pax: 2 },
        ],
        contact: { name: "Nattapol Guest", phone: "0812345678", email: "guest@seatoo.co" },
        passengers: [{ fullName: "Nattapol Guest", idNumber: "AA1234567", nationality: "TH" }],
      },
      SIGNED,
    );
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.order.code).toMatch(/^SO-/);
    expect(res.order.status).toBe("pending_payment");
    expect(res.order.pricing.bundleDiscountRate).toBe(0.05);
    expect(res.order.parkPassDedup.applies).toBe(false); // dedup needs 2 park items; covered in domain tests
    expect(res.order.vouchers).toHaveLength(0);

    const paid = await markOrderPaid(res.order.code, "promptpay");
    expect(paid?.status).toBe("confirmed");
    expect(paid?.vouchers).toHaveLength(2);
    expect(paid?.vouchers.map((v) => v.color)).toEqual(["sand", "teal"]);
    expect(paid?.vouchers[1].magicToken).toMatch(/^op_/);

    const loaded = await getOrder(res.order.code);
    expect(loaded?.vouchers[1].voucherCode).toBe(`${res.order.code}-AC2`);

    const rescheduled = await rescheduleOrderVoucher(res.order.code, `${res.order.code}-AC2`, "2026-12-17");
    expect(rescheduled.ok).toBe(true);
    if (rescheduled.ok) {
      expect(rescheduled.order.vouchers[1].date).toBe("2026-12-17");
    }

    // Partner App QR redemption on Stay voucher (idempotent)
    const r1 = await redeemVoucher(`${res.order.code}-ST1`, "Pak Bara Host");
    expect(r1.ok).toBe(true);
    if (r1.ok) {
      expect(r1.alreadyRedeemed).toBe(false);
      expect(r1.voucher.status).toBe("redeemed");
    }
    const r2 = await redeemVoucher(`${res.order.code}-ST1`, "Pak Bara Host");
    expect(r2.ok && r2.alreadyRedeemed).toBe(true);

    // Local Captain LINE Magic Link 1-tap flow on Activity voucher (PDPA-minimized)
    const tok = paid!.vouchers[1].magicToken!;
    const magicView = await getOperatorMagicRun(tok);
    expect((magicView as { guestFirstName?: string } | null)?.guestFirstName).toBe("Nattapol");
    const accepted = await updateOperatorMagicRun(tok, "accept");
    expect(accepted.ok && accepted.run.operatorStatus === "accepted").toBe(true);
    // R-19: not redeemable before the trip day; on the day it works
    const early = await updateOperatorMagicRun(tok, "redeem");
    expect(early).toEqual({ ok: false, error: "voucher_not_redeemable" });
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(`${paid!.vouchers[1].date}T03:00:00Z`));
    const done = await updateOperatorMagicRun(tok, "redeem");
    expect(done.ok && done.run.status === "redeemed").toBe(true);
    vi.useRealTimers();

    // Backoffice Financial Ledger reflects both vouchers redeemed (ready T+1), none locked
    const dash = await getOpsMarketplaceDashboard();
    const orderRows = dash.ledger.rows.filter((x) => x.orderCode === res.order.code);
    expect(orderRows.filter((x) => x.escrowStatus === "ready_for_payout")).toHaveLength(2);
    expect(orderRows.filter((x) => x.escrowStatus === "escrow_locked")).toHaveLength(0);

    // Public guest redaction strips operator magicToken from every voucher
    const redacted = redactOrderForGuest(paid!);
    expect(redacted.vouchers.every((v) => v.magicToken === undefined)).toBe(true);
    expect(redacted.passengers[0].idNumber).toBe("•••••4567"); // R-6
  });

  it("requires authenticated userId to redeem SEATOO Points and prevents double-spend across pending orders", async () => {
    const userId = "u_pts_guard";
    const phone = "0891112233";
    await mutateDb((db) => {
      db.users.push({
        id: userId,
        phone,
        name: "Points Tester",
        role: "traveler",
        points: 1000,
        createdAt: new Date().toISOString(),
      });
    });

    // Unauthenticated attempt with victim phone cannot redeem points
    const unauth = await createOrder(
      {
        items: [{ itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-20", pax: 1 }],
        contact: { name: "Attacker", phone },
        redeemPoints: 1000,
      },
      SIGNED,
    );
    expect(unauth.ok).toBe(true);
    if (unauth.ok) {
      expect(unauth.order.pricing.pointsRedeemed).toBeUndefined();
    }

    // First authenticated pending order reserves 1000 points (฿100 discount)
    const first = await createOrder(
      {
        items: [{ itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-20", pax: 1 }],
        contact: { name: "Points Tester", phone },
        redeemPoints: 1000,
        userId,
      },
      SIGNED,
    );
    expect(first.ok).toBe(true);
    if (first.ok) {
      expect(first.order.pricing.pointsRedeemed).toBe(1000);
      expect(first.order.pricing.pointsDiscountThb).toBe(100);
    }

    // Second concurrent pending order cannot reuse the same 1000 reserved points
    const second = await createOrder(
      {
        items: [{ itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-21", pax: 1 }],
        contact: { name: "Points Tester", phone },
        redeemPoints: 1000,
        userId,
      },
      SIGNED,
    );
    expect(second.ok).toBe(true);
    if (second.ok) {
      expect(second.order.pricing.pointsRedeemed).toBeUndefined();
    }

    // P-27: Retrying createOrder with same idempotencyKey returns the existing order
    const idemA = await createOrder(
      {
        items: [{ itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-22", pax: 1 }],
        contact: { name: "Idem Guest", phone: "0899990000" },
        idempotencyKey: "order-idem-123",
      },
      SIGNED,
    );
    const idemB = await createOrder(
      {
        items: [{ itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-22", pax: 1 }],
        contact: { name: "Idem Guest", phone: "0899990000" },
        idempotencyKey: "order-idem-123",
      },
      SIGNED,
    );
    expect(idemA.ok && idemB.ok && idemA.order.code === idemB.order.code).toBe(true);
  });

  it("GL-2/GL-3: refuses unsigned items, sends the core transfer to /book, and ignores points redemption by default", async () => {
    const refused = await createOrder({
      contact: { name: "Guard Test", phone: "0812223333" },
      items: [{ itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-11", pax: 2 }],
    });
    expect(refused).toEqual({ ok: false, error: "item_not_bookable", notBookable: ["lipe-4-island-inner-snorkel"] });

    const transfer = await createOrder(
      {
        contact: { name: "Guard Test", phone: "0812223333" },
        items: [{ itemSlug: "hdy-lipe-roundtrip", optionId: "roundtrip-standard", date: "2026-12-10", pax: 1 }],
      },
      { isBookable: () => true },
    );
    expect(transfer).toEqual({ ok: false, error: "use_booking_flow", notBookable: ["hdy-lipe-roundtrip"] });

    const ok = await createOrder(
      {
        contact: { name: "Guard Test", phone: "0812223333" },
        items: [{ itemSlug: "lipe-4-island-inner-snorkel", optionId: "private-boat", date: "2026-12-10", pax: 2 }],
        redeemPoints: 1000,
        userId: "anyone",
      },
      { isBookable: () => true },
    );
    expect(ok.ok).toBe(true);
    if (ok.ok) expect(ok.order.pricing.pointsRedeemed).toBeUndefined();
  });
});
