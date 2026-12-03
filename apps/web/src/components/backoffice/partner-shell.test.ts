import { describe, expect, it } from "vitest";
import { label } from "@seatoo/design-tokens";
import { VIEW_NAV } from "./partner-shell";

describe("D-2 · sidebar labels", () => {
  it("never show internal words like legacy / เดิม", () => {
    for (const item of VIEW_NAV) {
      expect(item.label.en).not.toMatch(/legacy/i);
      expect(item.label.th).not.toMatch(/เดิม/);
    }
  });

  it("names the driver view with the design-token role word", () => {
    const driver = VIEW_NAV.find((v) => v.view === "driver");
    expect(driver?.label).toEqual({ th: label("role.driver", "th"), en: label("role.driver", "en") });
  });
});

describe("X-1 · cut portals", () => {
  it("has no captain, shop or brand view in the sidebar", () => {
    expect(VIEW_NAV.map((v) => v.view)).toEqual(["admin", "pier", "resort", "driver"]);
  });
});
