import { describe, expect, it } from "vitest";
import { colors, errorText, label, toneOf } from "./index";

describe("design tokens", () => {
  it("labels exist in both languages", () => {
    expect(label("booking.confirmed", "en")).toBe("Confirmed");
    expect(label("booking.confirmed", "th")).toBe("ยืนยันแล้ว");
  });
  it("unknown error codes fall back", () => {
    expect(errorText("invalid_otp", "en")).toBe("Incorrect code.");
    expect(errorText("brand_new_code", "en")).toBe(label("error.unknown", "en"));
  });
  it("status tones", () => {
    expect(toneOf("guarantee", "at_risk")).toBe(colors.warn);
    expect(toneOf("booking", "nope")).toBe(colors.muted);
  });
});
