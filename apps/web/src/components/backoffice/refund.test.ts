import { afterEach, describe, expect, it, vi } from "vitest";
import { canRefund, checkRefundAmount, postRefund, refundBody, refundState, type RefundablePick } from "./refund";

const booking = (payment?: RefundablePick["payment"]): RefundablePick => ({
  quote: { total: 6800 } as RefundablePick["quote"],
  payment,
});

describe("P-20 · which bookings can be refunded", () => {
  it("not paid → no refund", () => {
    expect(refundState(booking())).toBe("not_paid");
    expect(refundState(booking({}))).toBe("not_paid");
    expect(canRefund(booking({}))).toBe(false);
  });

  it("paid with no refund → refundable", () => {
    const b = booking({ paidAt: "2026-12-01T10:00:00Z" });
    expect(refundState(b)).toBe("refundable");
    expect(canRefund(b)).toBe(true);
  });

  it("a done refund (full or partial) → no second refund", () => {
    for (const amountThb of [6800, 1000]) {
      const b = booking({ paidAt: "2026-12-01T10:00:00Z", refund: { status: "done", amountThb } });
      expect(refundState(b)).toBe("done");
      expect(canRefund(b)).toBe(false);
    }
  });

  it("a pending refund can be retried (the server decides: refund_in_progress or retry)", () => {
    const b = booking({ paidAt: "2026-12-01T10:00:00Z", refund: { status: "pending", amountThb: 6800 } });
    expect(refundState(b)).toBe("pending");
    expect(canRefund(b)).toBe(true);
  });
});

describe("P-20 · refund amount", () => {
  it("empty = full amount", () => {
    expect(checkRefundAmount("", 6800)).toEqual({ ok: true, amountThb: 6800, full: true });
    expect(checkRefundAmount("  ", 6800)).toEqual({ ok: true, amountThb: 6800, full: true });
  });

  it("accepts a part, with commas, ฿ and satang", () => {
    expect(checkRefundAmount("1,700", 6800)).toEqual({ ok: true, amountThb: 1700, full: false });
    expect(checkRefundAmount("฿ 250.505", 6800)).toEqual({ ok: true, amountThb: 250.51, full: false });
    expect(checkRefundAmount("6800", 6800)).toEqual({ ok: true, amountThb: 6800, full: true });
  });

  it("rejects 0, negatives, more than the total and text", () => {
    for (const v of ["0", "0.001", "-5", "6800.01", "10000", "abc", "1e3", "12a"]) {
      expect(checkRefundAmount(v, 6800), v).toEqual({ ok: false, error: "invalid_amount" });
    }
  });

  it("body leaves out amount for a full refund and an empty reason", () => {
    expect(refundBody({ amountThb: 6800, full: true }, "  ")).toEqual({});
    expect(refundBody({ amountThb: 1700, full: false }, " guest cancelled ")).toEqual({ amountThb: 1700, reason: "guest cancelled" });
  });
});

describe("P-20 · postRefund", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("POSTs to the refund route and returns the API error code on failure", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ error: "already_refunded" }), { status: 409 }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await postRefund("ST-ABC123", { reason: "x" });
    expect(r).toEqual({ ok: false, error: "already_refunded" });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/ops/bookings/ST-ABC123/refund");
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: "POST", body: JSON.stringify({ reason: "x" }) });
  });

  it("network failure → offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    expect(await postRefund("ST-ABC123", {})).toEqual({ ok: false, error: "offline" });
  });
});
