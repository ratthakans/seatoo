import { describe, expect, it } from "vitest";
import { holdLeft } from "./hold-countdown";

describe("holdLeft (R-22 pay deadline)", () => {
  const now = Date.parse("2030-01-15T03:00:00Z");
  it("counts down minutes and seconds", () => {
    expect(holdLeft("2030-01-15T03:14:32Z", now)).toEqual({ expired: false, text: "14:32" });
    expect(holdLeft("2030-01-15T03:00:05Z", now)).toEqual({ expired: false, text: "0:05" });
    expect(holdLeft("2030-01-15T05:01:02Z", now)).toEqual({ expired: false, text: "2:01:02" });
  });
  it("says expired at zero, and nothing without a deadline", () => {
    expect(holdLeft("2030-01-15T02:59:00Z", now)).toEqual({ expired: true, text: "0:00" });
    expect(holdLeft(undefined, now)).toBeNull();
    expect(holdLeft("soon", now)).toBeNull();
  });
});
