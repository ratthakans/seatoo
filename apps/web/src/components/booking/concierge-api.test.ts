import { describe, expect, it } from "vitest";
import { errorText as tokenErrorText } from "@seatoo/design-tokens";
import { errorText } from "./concierge-api";

const BOOKING_CODES = [
  "pdpa_required",
  "invalid_date",
  "date_in_past",
  "return_before_outbound",
  "invalid_contact",
  "invalid_passengers",
  "unknown_flight",
  "lands_after_cutoff",
  "not_eligible",
  "unknown_resort",
  "flight_quota_full",
  "not_payable",
  "invalid_card_token",
  "payments_unavailable",
  "not_found",
  "network_error",
  "rate_limited",
  "too_late_today",
  "previous_checkout_open",
  "phone_mismatch",
];

describe("errorText (booking)", () => {
  const unknown = { th: tokenErrorText("unknown", "th"), en: tokenErrorText("unknown", "en") };

  it("every booking error code has its own design-token text", () => {
    for (const code of BOOKING_CODES) {
      expect(errorText(code, "en"), code).not.toBe(unknown.en);
      expect(errorText(code, "th"), code).not.toBe(unknown.th);
    }
  });

  it("aliases map to the same words as their token key", () => {
    expect(errorText("not_eligible", "en")).toBe(errorText("lands_after_cutoff", "en"));
    expect(errorText("network_error", "th")).toBe(tokenErrorText("network", "th"));
  });

  it("unknown codes fall back to the generic message", () => {
    expect(errorText("something_new", "en")).toBe(unknown.en);
  });
});
