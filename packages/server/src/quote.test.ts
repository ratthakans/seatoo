import { describe, expect, it } from "vitest";
import { guestTotal } from "@seatoo/domain/concierge";
import { quoteConcierge } from "./quote";

describe("server quote", () => {
  it("matches the guest total and pays the resort 10%", () => {
    const q = quoteConcierge(2, { type: "resort", resortSlug: "idyllic-concept" });
    expect(q.total).toBe(guestTotal(2).total);
    expect(q.resortCommission).toBe(680);
    expect(q.estimatedContribution).toBeLessThan(q.total);
  });
  it("direct bookings pay no commission", () => {
    expect(quoteConcierge(1, { type: "direct" }).resortCommission).toBe(0);
  });
});
