import { describe, expect, it } from "vitest";
import { convertFromThb, formatMoney } from "./currency";
import { calculatePointsEarned, calculatePointsRedemption, REVIEW_BONUS_POINTS } from "./loyalty";

describe("Multi-Currency Display & SEATOO Points Loyalty (v10.1 Phase 4)", () => {
  it("converts and formats THB into USD, EUR, SGD and AUD", () => {
    expect(formatMoney(3400, "THB")).toBe("฿3,400");
    expect(convertFromThb(3450, "USD")).toBe(100);
    expect(formatMoney(3450, "USD")).toBe("≈ $100");
    expect(formatMoney(3750, "EUR")).toBe("≈ €100");
    expect(formatMoney(2580, "SGD")).toBe("≈ S$100");
    expect(formatMoney(2280, "AUD")).toBe("≈ A$100");
  });

  it("earns 10 pts per ฿100 and caps redemption at 10% of order total", () => {
    expect(calculatePointsEarned(3400)).toBe(340);
    expect(calculatePointsEarned(9600)).toBe(960);
    expect(REVIEW_BONUS_POINTS).toBe(100);

    // User has 5,000 pts, order is ฿3,400 → max 10% = ฿340 (3,400 pts)
    const capped = calculatePointsRedemption(5000, 5000, 3400);
    expect(capped).toEqual({ pointsUsed: 3400, discountThb: 340 });

    // User only has 500 pts → ฿50 discount
    const limited = calculatePointsRedemption(1000, 500, 3400);
    expect(limited).toEqual({ pointsUsed: 500, discountThb: 50 });
  });
});
