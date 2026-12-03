import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ConciergeBooking } from "@seatoo/domain/concierge";

// Throwaway database: must be set before db.ts is loaded.
process.env.SEATOO_DB_DIR = mkdtempSync(join(tmpdir(), "seatoo-refund-"));
let db: typeof import("./db");
let refunds: typeof import("./refunds");

function paid(code: string, over: Partial<ConciergeBooking> = {}): ConciergeBooking {
  return {
    code,
    productId: "hdy-lipe-roundtrip",
    createdAt: "2026-12-01T00:00:00.000Z",
    status: "confirmed",
    source: { type: "direct" },
    contact: { name: "Emma", phone: "0812345678" },
    passengers: [{ fullName: "Emma", idNumber: "X1", nationality: "INTL" }],
    pdpaAcceptedAt: "2026-12-01T00:00:00.000Z",
    date: "2099-12-10",
    flight: { code: "FD3102", scheduledArrival: "08:05" },
    boat: "13:30",
    cutoff: "09:15",
    returnDate: "2099-12-13",
    quote: {
      productId: "x",
      pax: 1,
      pricePerPerson: 3400,
      total: 3400,
      resortCommission: 0,
      parkFeeDueOnSite: 200,
      estimatedCost: 0,
      estimatedContribution: 0,
    },
    payment: { method: "card", chargeId: `pi_test_${code}`, paidAt: "2026-12-01T00:05:00.000Z" },
    ...over,
  } as ConciergeBooking;
}

beforeAll(async () => {
  db = await import("./db");
  refunds = await import("./refunds");
  await db.mutateDb((d) => {
    d.bookings.push(
      paid("RF1"),
      paid("RF2", {
        status: "cancelled",
        cancelReason: "payment_timeout",
        payment: { method: "card", chargeId: "pi_test_RF2", paidAt: "x", lateRefundRequired: true },
      }),
      paid("RF3", { status: "pending_payment", payment: undefined }),
      paid("RF4"),
      paid("RF5"),
      paid("RF6"),
      paid("RF7", { status: "completed" }),
    );
  });
});

afterEach(() => {
  delete process.env.STRIPE_SECRET_KEY;
  vi.unstubAllGlobals();
});

const booking = async (code: string) => (await db.readDb()).bookings.find((b) => b.code === code)!;

/** Fake Stripe: GET /refunds lists `existing` refunds; POST /refunds succeeds unless `fail`. */
function fakeStripe(
  opts: { existing?: { id: string; amount: number; status?: string; metadata: Record<string, string> }[]; fail?: boolean } = {},
) {
  process.env.STRIPE_SECRET_KEY = "sk_test_x";
  const calls: { method: string; url: string; body?: string; headers?: Record<string, string> }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: { method?: string; body?: string; headers?: Record<string, string> }) => {
      calls.push({ method: init.method ?? "GET", url, body: init.body, headers: init.headers });
      if ((init.method ?? "GET") === "GET") return new Response(JSON.stringify({ data: opts.existing ?? [] }));
      if (opts.fail) return new Response(JSON.stringify({ error: { message: "insufficient_funds" } }), { status: 400 });
      return new Response(JSON.stringify({ id: "re_test_1" }));
    }),
  );
  return calls;
}

describe("refunds (P-20)", () => {
  it("sandbox: full refund cancels a confirmed booking and clears the late-refund flag", async () => {
    const b = await refunds.refundBooking("rf1", { reason: "guest cancelled" }, "Ops");
    expect(b.status).toBe("cancelled");
    expect(b.cancelReason).toBe("refunded");
    expect(b.payment?.refund).toMatchObject({ status: "done", amountThb: 3400, provider: "local", by: "Ops", reason: "guest cancelled" });

    const late = await refunds.refundBooking("RF2", {}, "Ops");
    expect(late.payment?.lateRefundRequired).toBe(false);
    expect(late.cancelReason).toBe("payment_timeout"); // already cancelled: keep why
  });

  it("refuses a second refund, unpaid bookings, bad amounts and unknown codes", async () => {
    await expect(refunds.refundBooking("RF1", {}, "Ops")).rejects.toThrow("already_refunded");
    await expect(refunds.refundBooking("RF3", {}, "Ops")).rejects.toThrow("not_paid");
    await expect(refunds.refundBooking("RF4", { amountThb: 5000 }, "Ops")).rejects.toThrow("invalid_amount");
    await expect(refunds.refundBooking("RF4", { amountThb: -1 }, "Ops")).rejects.toThrow("invalid_amount");
    await expect(refunds.refundBooking("RF4", { amountThb: "100" }, "Ops")).rejects.toThrow("invalid_amount");
    await expect(refunds.refundBooking("NOPE", {}, "Ops")).rejects.toThrow("not_found");
  });

  it("a double click refunds once", async () => {
    const calls = fakeStripe();
    const results = await Promise.allSettled([refunds.refundBooking("RF4", {}, "Ops"), refunds.refundBooking("RF4", {}, "Ops")]);
    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect((results.find((r) => r.status === "rejected") as PromiseRejectedResult).reason.code).toBe("refund_in_progress");
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
    expect(calls.find((c) => c.method === "POST")?.body).toContain("amount=340000");
    expect((await booking("RF4")).payment?.refund?.refundId).toBe("re_test_1");
    const post = calls.find((c) => c.method === "POST")!;
    expect(post.body).toContain("payment_intent=pi_test_RF4");
    expect(post.headers?.["Idempotency-Key"]).toBe("refund-RF4-340000");
  });

  it("when Stripe says no, nothing is recorded and ops can retry", async () => {
    fakeStripe({ fail: true });
    await expect(refunds.refundBooking("RF5", {}, "Ops")).rejects.toThrow("refund_failed");
    expect((await booking("RF5")).payment?.refund).toBeUndefined();
    expect((await booking("RF5")).status).toBe("confirmed");
    fakeStripe();
    expect((await refunds.refundBooking("RF5", {}, "Ops")).payment?.refund?.status).toBe("done");
  });

  it("finds an earlier refund Stripe made but we never recorded, instead of paying twice", async () => {
    const calls = fakeStripe({ existing: [{ id: "re_earlier", amount: 340000, metadata: { booking: "RF6" } }] });
    const b = await refunds.refundBooking("RF6", {}, "Ops");
    expect(b.payment?.refund?.refundId).toBe("re_earlier");
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("a partial refund after the trip keeps the booking completed", async () => {
    const b = await refunds.refundBooking("RF7", { amountThb: 500 }, "Ops");
    expect(b.status).toBe("completed");
    expect(b.payment?.refund?.amountThb).toBe(500);
  });
});
