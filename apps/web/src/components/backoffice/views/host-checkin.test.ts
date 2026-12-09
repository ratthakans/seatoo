import { describe, expect, it } from "vitest";
import { beachConfirmText, needsConfirm, visibleCheckInPoints } from "./host-checkin";

describe("visibleCheckInPoints (owner 2026-12-09)", () => {
  it("hides airport check-in from the pier Host", () => {
    expect(visibleCheckInPoints("pier")).toEqual(["pier", "beach"]);
  });
  it("admin keeps airport check-in", () => {
    expect(visibleCheckInPoints("admin")).toEqual(["airport", "pier", "beach"]);
  });
});

describe("beach check-in confirmation", () => {
  it("only beach asks first (it completes the booking)", () => {
    expect(needsConfirm("beach")).toBe(true);
    expect(needsConfirm("pier")).toBe(false);
    expect(needsConfirm("airport")).toBe(false);
  });
  it("names the booking, guest and pax in both languages", () => {
    const b = { code: "ST-ABC123", contact: { name: "Mali" }, quote: { pax: 2 } };
    const en = beachConfirmText(b, (_th, en) => en);
    const th = beachConfirmText(b, (th) => th);
    expect(en).toContain("ST-ABC123");
    expect(en).toContain("Mali");
    expect(en).toContain("completed");
    expect(th).toContain("ST-ABC123");
    expect(th).toContain("2 ท่าน");
  });
});
