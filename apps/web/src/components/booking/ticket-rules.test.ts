import { describe, expect, it } from "vitest";
import { errorText as tokenErrorText, toneOf } from "@seatoo/design-tokens";
import { gateFeedbackBody, looksMasked, PAY_RETRY_MS, payErrorView, ticketNotice } from "./ticket-rules";

describe("gate feedback (A2)", () => {
  it("'can't find driver' sends the key when we have it, otherwise nothing extra — never a phone", () => {
    expect(gateFeedbackBody("needs_help", { key: "k_12345678" })).toEqual({ feedback: "needs_help", key: "k_12345678" });
    expect(gateFeedbackBody("needs_help", {})).toEqual({ feedback: "needs_help" });
    expect(gateFeedbackBody("needs_help", { phone: "0812345678" })).toEqual({ feedback: "needs_help" });
  });

  it("'met my driver' needs proof: the key, or the typed phone; neither → ask for the phone", () => {
    expect(gateFeedbackBody("met_driver", { key: "k_12345678", phone: "081" })).toEqual({ feedback: "met_driver", key: "k_12345678" });
    expect(gateFeedbackBody("met_driver", { phone: " 0812345678 " })).toEqual({ feedback: "met_driver", phone: "0812345678" });
    expect(gateFeedbackBody("met_driver", { phone: "  " })).toBeNull();
    expect(gateFeedbackBody("met_driver", {})).toBeNull();
  });

  it("spots a masked booking from the •••• phone", () => {
    expect(looksMasked({ contact: { name: "S.", phone: "•••• 78" } })).toBe(true);
    expect(looksMasked({ contact: { name: "Somchai", phone: "0812345678" } })).toBe(false);
  });
});

describe("refund / cancellation notice (A2)", () => {
  const paid = { method: "card" as const, paidAt: "2030-01-15T03:00:00Z", refundDue: true };

  it("duplicate: the trip is still on, refund the amount", () => {
    const n = ticketNotice({ status: "confirmed", payment: { ...paid, refundReason: "duplicate", refundDueThb: 3400 } }, "en")!;
    expect(n.kind).toBe("duplicate");
    expect(n.body).toBe("You paid twice — your trip is still on. We'll refund ฿3,400.");
    expect(n.color).toBe(toneOf("booking", "pending_payment"));
    const th = ticketNotice({ status: "confirmed", payment: { ...paid, refundReason: "duplicate", refundDueThb: 3400 } }, "th")!;
    expect(th.body).toContain("ทริปของคุณยังอยู่ตามเดิม");
    expect(th.body).toContain("฿3,400");
  });

  it("too_late_today: cancelled, full refund, in the cancelled tone", () => {
    const b = {
      status: "cancelled" as const,
      cancelReason: "too_late_today" as const,
      payment: { ...paid, refundReason: "too_late_today" as const, refundDueThb: 6800 },
    };
    const en = ticketNotice(b, "en")!;
    expect(en.kind).toBe("too_late_today");
    expect(en.body).toBe("This booking was cancelled (too late to arrange today's van). We'll refund ฿6,800 in full.");
    expect(en.color).toBe(toneOf("booking", "cancelled"));
    expect(ticketNotice(b, "th")!.body).toBe("การจองนี้ถูกยกเลิก (ชำระเงินช้าเกินกว่าจะจัดรถตู้ของวันนี้ได้ทัน) เราจะคืนเงิน ฿6,800 ให้คุณเต็มจำนวน");
  });

  it("late_paid: cancelled (paid after the hold)", () => {
    const n = ticketNotice({ status: "cancelled", payment: { ...paid, refundReason: "late_paid", refundDueThb: 3400 } }, "en")!;
    expect(n.body).toBe("This booking was cancelled (paid after the hold ended). We'll refund ฿3,400 in full.");
  });

  it("too_late_today after the refund is done still explains the cancellation; nothing to say otherwise", () => {
    const done = ticketNotice(
      { status: "cancelled", cancelReason: "too_late_today", payment: { method: "card", refundDue: false } },
      "en",
    )!;
    expect(done.kind).toBe("cancelled_too_late");
    expect(done.body).toContain("too late to arrange today's van");
    expect(ticketNotice({ status: "confirmed", payment: { method: "card" } }, "en")).toBeNull();
    expect(ticketNotice({ status: "cancelled", cancelReason: "payment_timeout" }, "en")).toBeNull();
  });

  it("an older answer without refundReason keeps the generic 'refund on its way'", () => {
    expect(ticketNotice({ status: "confirmed", payment: paid }, "en")!.kind).toBe("refund_due");
  });
});

describe("pay errors (A2)", () => {
  it("owner_only shows the token text plus the sign-in hint", () => {
    const v = payErrorView("owner_only", "en");
    expect(v.text).toBe(tokenErrorText("owner_only", "en"));
    expect(v.text).toContain("sign in");
    expect(v.signInHint).toBe(true);
    expect(v.retryAfterMs).toBe(0);
    expect(payErrorView("owner_only", "th").text).toBe(tokenErrorText("owner_only", "th"));
  });

  it("pay_in_progress keeps the buttons off for ~3 s; 429 uses the token words", () => {
    expect(payErrorView("pay_in_progress", "en")).toEqual({
      text: tokenErrorText("pay_in_progress", "en"),
      signInHint: false,
      retryAfterMs: PAY_RETRY_MS,
    });
    expect(PAY_RETRY_MS).toBe(3000);
    expect(payErrorView("rate_limited", "en").text).toContain("try again in an hour");
  });
});
