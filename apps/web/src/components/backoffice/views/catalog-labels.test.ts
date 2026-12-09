import { describe, expect, it } from "vitest";
import { colors } from "@seatoo/design-tokens";
import { listCatalog } from "@seatoo/domain/marketplace";
import { mergeRatings, ratingLabel, saleStatus } from "./catalog-labels";

const th = (a: string) => a;
const en = (_: string, b: string) => b;

describe("ratingLabel", () => {
  it("shows stars only with a verified rating", () => {
    expect(ratingLabel({ rating: 4.83, reviews: 12 }, en)).toBe("★ 4.8 (12 verified)");
    expect(ratingLabel({ rating: 4.83, reviews: 12 }, th)).toBe("★ 4.8 (12 รีวิวยืนยันแล้ว)");
  });

  it("says no verified reviews when the server sent none", () => {
    expect(ratingLabel({}, en)).toBe("No verified reviews yet");
    expect(ratingLabel({}, th)).toBe("ยังไม่มีรีวิวจริง");
    expect(ratingLabel({ rating: 4.5 }, en)).toBe("No verified reviews yet");
  });
});

describe("saleStatus", () => {
  it("marks bookable items on sale with the ok tone", () => {
    expect(saleStatus({ bookable: true }, en)).toEqual({ status: "on_sale", text: "On sale", color: colors.ok });
  });

  it("marks the rest enquire only with the muted tone", () => {
    expect(saleStatus({ bookable: false }, th)).toEqual({
      status: "enquire_only",
      text: "สอบถามเท่านั้น (ยังไม่มีสัญญา)",
      color: colors.muted,
    });
  });

  it("only the signed round trip is on sale today", () => {
    const onSale = listCatalog({ route: "lipe" }).filter((i) => saleStatus(i, en).status === "on_sale");
    expect(onSale.map((i) => i.slug)).toEqual(["hdy-lipe-roundtrip"]);
  });
});

describe("mergeRatings", () => {
  it("adds verified ratings by slug and leaves others without", () => {
    const merged = mergeRatings([{ slug: "a" }, { slug: "b" }], [{ slug: "a", rating: 4.9, reviews: 7 }, { slug: "b" }]);
    expect(merged).toEqual([{ slug: "a", rating: 4.9, reviews: 7 }, { slug: "b" }]);
  });
});
