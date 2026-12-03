import { describe, expect, it } from "vitest";
import { canonicalPhone, samePhone } from "./phone";

describe("canonicalPhone", () => {
  it("puts Thai local numbers in international form", () => {
    expect(canonicalPhone("081-234-5678")).toBe("66812345678");
    expect(canonicalPhone("+66 81 234 5678")).toBe("66812345678");
    expect(canonicalPhone("66812345678")).toBe("66812345678");
  });
  it("leaves other countries as digits", () => {
    expect(canonicalPhone("+44 7700 900123")).toBe("447700900123");
  });
  it("matches the same line written differently", () => {
    expect(samePhone("0812345678", "+66812345678")).toBe(true);
    expect(samePhone("0812345678", "0812345679")).toBe(false);
    expect(samePhone("", "")).toBe(false);
  });
});
