import { describe, expect, it } from "vitest";
import { isTrulyEmpty, kpiText, loadState } from "./load-state";

describe("loadState (R-12)", () => {
  it("is error whenever there is an error, even with older data", () => {
    expect(loadState(null, "offline")).toBe("error");
    expect(loadState([1, 2], "server_error")).toBe("error");
  });
  it("is loading with no data and no error", () => {
    expect(loadState(null, null)).toBe("loading");
    expect(loadState(undefined, undefined)).toBe("loading");
  });
  it("is ready with data (an empty list or 0 is real data)", () => {
    expect(loadState([], null)).toBe("ready");
    expect(loadState(0, null)).toBe("ready");
  });
});

describe("kpiText (R-12)", () => {
  const fmt = (n: number) => `฿${n}`;
  it("never shows ฿0 for a failed load", () => {
    expect(kpiText<number>(null, "offline", fmt)).toBe("—");
    expect(kpiText(0, "server_error", fmt)).toBe("—");
  });
  it("shows … while loading and the value once loaded", () => {
    expect(kpiText<number>(null, null, fmt)).toBe("…");
    expect(kpiText(0, null, fmt)).toBe("฿0");
  });
});

describe("isTrulyEmpty (R-12)", () => {
  it("only says 'nothing here' for a list that loaded and is empty", () => {
    expect(isTrulyEmpty([], null)).toBe(true);
    expect(isTrulyEmpty(null, null)).toBe(false);
    expect(isTrulyEmpty([], "offline")).toBe(false);
    expect(isTrulyEmpty([1], null)).toBe(false);
  });
});
