import { describe, expect, it } from "vitest";
import { payOutcome } from "./pay-outcome";

describe("payOutcome (Stripe Checkout)", () => {
  it("sandbox success → paid (reload the booking)", () => {
    expect(payOutcome({ status: "successful", provider: "sandbox" })).toEqual({ kind: "paid" });
  });

  it("live pending with a checkoutUrl → redirect to Stripe", () => {
    const url = "https://checkout.stripe.com/c/pay/cs_test_123";
    expect(payOutcome({ status: "pending", checkoutUrl: url, failureMessage: null })).toEqual({ kind: "redirect", url });
  });

  it("failed → error with Stripe's message", () => {
    expect(payOutcome({ status: "failed", checkoutUrl: null, failureMessage: "Card declined" })).toEqual({
      kind: "failed",
      message: "Card declined",
    });
  });

  it("pending without a checkoutUrl is a failure with no message (caller shows token text)", () => {
    expect(payOutcome({ status: "pending", checkoutUrl: null, failureMessage: null })).toEqual({ kind: "failed", message: null });
    expect(payOutcome({ status: "pending" })).toEqual({ kind: "failed", message: null });
  });

  it("never redirects to a non-http(s) or malformed URL", () => {
    expect(payOutcome({ status: "pending", checkoutUrl: "javascript:alert(1)" }).kind).toBe("failed");
    expect(payOutcome({ status: "pending", checkoutUrl: "not a url" }).kind).toBe("failed");
  });

  it("a failed status never redirects even if a URL is present", () => {
    expect(payOutcome({ status: "failed", checkoutUrl: "https://checkout.stripe.com/x", failureMessage: "  " })).toEqual({
      kind: "failed",
      message: null,
    });
  });
});

describe("payFailureText (R-22)", () => {
  it("previous_checkout_open → design-token words in both languages", async () => {
    const { payFailureText } = await import("./pay-outcome");
    const { errorText } = await import("@seatoo/design-tokens");
    for (const lang of ["th", "en"] as const) {
      expect(payFailureText("previous_checkout_open", lang)).toBe(errorText("previous_checkout_open", lang));
      expect(payFailureText("previous_checkout_open", lang)).not.toBe(errorText("unknown", lang));
    }
  });

  it("keeps Stripe's own sentence; nothing → payments_unavailable", async () => {
    const { payFailureText } = await import("./pay-outcome");
    const { errorText } = await import("@seatoo/design-tokens");
    expect(payFailureText("Card declined", "en")).toBe("Card declined");
    expect(payFailureText(null, "th")).toBe(errorText("payments_unavailable", "th"));
  });
});
