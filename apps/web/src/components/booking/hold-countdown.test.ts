import { describe, expect, it } from "vitest";
import { holdLeft, holdLeftFromServer } from "./hold-countdown";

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

describe("holdLeftFromServer (A2: server clock, not the phone's)", () => {
  it("counts down from holdSecondsLeft by the time since we received it", () => {
    expect(holdLeftFromServer(872, 0)).toEqual({ expired: false, text: "14:32" });
    expect(holdLeftFromServer(872, 2_000)).toEqual({ expired: false, text: "14:30" });
    expect(holdLeftFromServer(7262, 0)).toEqual({ expired: false, text: "2:01:02" });
  });
  it("ignores the wall clock: a phone 1 hour off still shows the server's time", () => {
    // `holdLeft` with the phone clock an hour behind would say 1:14:32; the server number does not care.
    expect(holdLeft("2030-01-15T03:14:32Z", Date.parse("2030-01-15T02:00:00Z"))?.text).toBe("1:14:32");
    expect(holdLeftFromServer(872, 0)?.text).toBe("14:32");
  });
  it("expires at zero and is absent without a number", () => {
    expect(holdLeftFromServer(5, 6_000)).toEqual({ expired: true, text: "0:00" });
    expect(holdLeftFromServer(0, 0)).toEqual({ expired: true, text: "0:00" });
    expect(holdLeftFromServer(undefined, 0)).toBeNull();
  });
});
