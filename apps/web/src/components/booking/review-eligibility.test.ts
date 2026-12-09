import { describe, expect, it } from "vitest";
import { canReviewVoucher } from "./review-eligibility";

describe("canReviewVoucher (R-8)", () => {
  it("allows a review only after the pass was used", () => {
    expect(canReviewVoucher({ status: "redeemed" })).toBe(true);
  });

  it("hides the review form before the trip", () => {
    for (const status of ["issued", "pending", "cancelled", "refunded", ""]) {
      expect(canReviewVoucher({ status }), status).toBe(false);
    }
  });
});
