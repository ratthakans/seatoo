import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createCheckout, retrieveCheckout, reuseOrCreateCheckout, sandboxPayments, verifyWebhookSignature } from "./payments";

afterEach(() => {
  delete process.env.STRIPE_SECRET_KEY;
  vi.unstubAllGlobals();
});

const sign = (body: string, t: number, secret = "whsec_test") =>
  `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;

describe("Stripe webhook signature (S-10)", () => {
  const body = JSON.stringify({ type: "checkout.session.completed" });
  const now = 1_800_000_000;

  it("accepts a correct, fresh signature", () => {
    expect(verifyWebhookSignature(body, sign(body, now), { secret: "whsec_test", nowSec: now })).toBe(true);
    // Stripe may send several v1 values during secret rotation
    expect(
      verifyWebhookSignature(body, `${sign(body, now, "old")},v1=${sign(body, now).split("v1=")[1]}`, {
        secret: "whsec_test",
        nowSec: now,
      }),
    ).toBe(true);
  });

  it("rejects a wrong secret, a changed body, an old timestamp, a missing header or no secret", () => {
    expect(verifyWebhookSignature(body, sign(body, now, "other"), { secret: "whsec_test", nowSec: now })).toBe(false);
    expect(verifyWebhookSignature(body + " ", sign(body, now), { secret: "whsec_test", nowSec: now })).toBe(false);
    expect(verifyWebhookSignature(body, sign(body, now - 301), { secret: "whsec_test", nowSec: now })).toBe(false);
    expect(verifyWebhookSignature(body, null, { secret: "whsec_test", nowSec: now })).toBe(false);
    expect(verifyWebhookSignature(body, sign(body, now), { secret: "", nowSec: now })).toBe(false);
  });
});

describe("Stripe Checkout (S-10)", () => {
  it("creates a THB session for the booking amount and method, with the booking code as metadata", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    const calls: { url: string; body: string; auth: string; version: string }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: { body: string; headers: Record<string, string> }) => {
        calls.push({ url, body: init.body, auth: init.headers.Authorization, version: init.headers["Stripe-Version"] });
        return new Response(JSON.stringify({ id: "cs_test_1", url: "https://checkout.stripe.com/c/pay/cs_test_1" }));
      }),
    );
    const r = await createCheckout({
      amountThb: 3400,
      method: "promptpay",
      description: "SEATOO ST-1",
      bookingCode: "ST-1",
      successUrl: "https://x/ok",
      cancelUrl: "https://x/no",
      locale: "th",
    });
    expect(r).toMatchObject({ sessionId: "cs_test_1", status: "pending", checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_1" });
    const sent = new URLSearchParams(calls[0].body);
    expect(calls[0].url).toBe("https://api.stripe.com/v1/checkout/sessions");
    expect(calls[0].auth).toBe("Bearer sk_test_x");
    expect(calls[0].version).toBe("2026-09-30.endive");
    expect(sent.get("line_items[0][price_data][unit_amount]")).toBe("340000");
    expect(sent.get("line_items[0][price_data][currency]")).toBe("thb");
    // Removed from Checkout in 2026-09-30.endive; the allow-list replaces it
    expect(sent.get("payment_method_types[0]")).toBeNull();
    expect(sent.get("allowed_payment_method_types[0]")).toBe("promptpay");
    expect(sent.get("locale")).toBe("th");
    expect(sent.get("metadata[bookingCode]")).toBe("ST-1");
    expect(sent.get("payment_intent_data[metadata][bookingCode]")).toBe("ST-1");
  });

  it("reads a paid session as successful with its PaymentIntent; ignores ids that aren't sessions", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              id: "cs_test_1",
              payment_status: "paid",
              status: "complete",
              amount_total: 340000,
              currency: "thb",
              metadata: { bookingCode: "ST-1" },
              payment_method_types: ["card"],
              payment_intent: "pi_123",
            }),
          ),
      ),
    );
    expect(await retrieveCheckout("cs_test_1")).toEqual({
      id: "cs_test_1",
      status: "successful",
      amountThb: 3400,
      currency: "THB",
      metadata: { bookingCode: "ST-1" },
      method: "card",
      paymentIntentId: "pi_123",
      checkoutUrl: null,
      email: null,
    });
    expect(await retrieveCheckout("../charges/x")).toBeNull();
  });

  it("P-26: reuses an existing open Stripe Checkout Session instead of opening a duplicate", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          id: "cs_test_open_1",
          status: "open",
          payment_status: "unpaid",
          amount_total: 340000,
          currency: "thb",
          metadata: { bookingCode: "ST-1" },
          payment_method_types: ["card"],
          url: "https://checkout.stripe.com/c/pay/cs_test_open_1",
        }),
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
    const r = await reuseOrCreateCheckout({
      amountThb: 3400,
      method: "card",
      description: "SEATOO ST-1",
      bookingCode: "ST-1",
      successUrl: "https://seatoo.co/ok",
      cancelUrl: "https://seatoo.co/cancel",
      existingSessionId: "cs_test_open_1",
      existingMethod: "card",
    });
    expect(r).toMatchObject({
      sessionId: "cs_test_open_1",
      status: "pending",
      checkoutUrl: "https://checkout.stripe.com/c/pay/cs_test_open_1",
      reused: true,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("/checkout/sessions/cs_test_open_1");
  });

  it("R-22: switching card → PromptPay closes the open card page before opening a new one", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    const open = {
      id: "cs_test_card_1",
      status: "open",
      payment_status: "unpaid",
      amount_total: 340000,
      currency: "thb",
      metadata: {},
      payment_method_types: ["card"],
      url: "https://checkout.stripe.com/x",
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(open)))
      .mockResolvedValueOnce(new Response(JSON.stringify({ ...open, status: "expired" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "cs_test_pp_2", url: "https://checkout.stripe.com/y" })));
    vi.stubGlobal("fetch", fetchMock);
    const r = await reuseOrCreateCheckout({
      amountThb: 3400,
      method: "promptpay",
      description: "SEATOO ST-1",
      bookingCode: "ST-1",
      successUrl: "https://seatoo.co/ok",
      cancelUrl: "https://seatoo.co/cancel",
      existingSessionId: "cs_test_card_1",
      existingMethod: "card",
    });
    expect(r).toMatchObject({ sessionId: "cs_test_pp_2", status: "pending" });
    expect(String(fetchMock.mock.calls[1][0])).toContain("/checkout/sessions/cs_test_card_1/expire");
    expect(fetchMock.mock.calls[1][1].method).toBe("POST");
  });

  it("R-22: if the old page can't be closed and is still open, don't open a second one", async () => {
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    const open = {
      id: "cs_test_card_1",
      status: "open",
      payment_status: "unpaid",
      amount_total: 340000,
      currency: "thb",
      metadata: {},
      payment_method_types: ["card"],
      url: "https://checkout.stripe.com/x",
    };
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify(open)))
      .mockResolvedValueOnce(new Response(JSON.stringify({ error: { message: "nope" } }), { status: 500 }))
      .mockResolvedValueOnce(new Response(JSON.stringify(open)));
    vi.stubGlobal("fetch", fetchMock);
    const r = await reuseOrCreateCheckout({
      amountThb: 3400,
      method: "promptpay",
      description: "SEATOO ST-1",
      bookingCode: "ST-1",
      successUrl: "https://seatoo.co/ok",
      cancelUrl: "https://seatoo.co/cancel",
      existingSessionId: "cs_test_card_1",
      existingMethod: "card",
    });
    expect(r).toMatchObject({ status: "failed", failureMessage: "previous_checkout_open" });
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("A2: Stripe doesn't answer about the old page → no second page", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 502 }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await reuseOrCreateCheckout({
      amountThb: 3400,
      method: "promptpay",
      description: "SEATOO ST-1",
      bookingCode: "ST-1",
      successUrl: "https://seatoo.co/ok",
      cancelUrl: "https://seatoo.co/cancel",
      existingSessionId: "cs_test_card_1",
      existingMethod: "card",
    });
    expect(r).toMatchObject({ status: "failed", failureMessage: "previous_checkout_open" });
    expect(fetchMock.mock.calls.some(([u]) => String(u).includes("/checkout/sessions") && !String(u).includes("cs_test"))).toBe(false); // no new session
  });

  it("sandbox only without a Stripe key", () => {
    expect(sandboxPayments()).toBe(true); // vitest is not production
    process.env.STRIPE_SECRET_KEY = "sk_test_x";
    expect(sandboxPayments()).toBe(false);
  });
});
