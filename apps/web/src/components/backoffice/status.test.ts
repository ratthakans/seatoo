import { describe, expect, it } from "vitest";
import { apiErrorText, bookingLabel, guaranteeLabel, LOCAL_ERRORS, roleLabel } from "./status";
import { strings } from "@seatoo/design-tokens";

describe("status words come from the design tokens", () => {
  it("labels guarantee, booking and role", () => {
    expect(guaranteeLabel("at_risk", "en")).toBe(strings["guarantee.at_risk"].en);
    expect(bookingLabel("pending_payment", "th")).toBe(strings["booking.pending_payment"].th);
    expect(roleLabel("pier", "en")).toBe(strings["role.pier"].en);
    expect(roleLabel("captain", "en")).toBe("captain");
  });
});

describe("apiErrorText", () => {
  it("uses the token text when the code has one", () => {
    expect(apiErrorText("invalid_resort_slug", "th")).toBe(strings["error.invalid_resort_slug"].th);
    expect(apiErrorText("forbidden", "en")).toBe(strings["error.forbidden"].en);
  });
  it("maps the client's own offline code to error.network", () => {
    expect(apiErrorText("offline", "en")).toBe(strings["error.network"].en);
  });
  it("falls back to local text only for codes the tokens lack", () => {
    expect(apiErrorText("phone_required", "en")).toBe(LOCAL_ERRORS.phone_required[1]);
    for (const code of Object.keys(LOCAL_ERRORS)) expect(`error.${code}` in strings).toBe(false);
  });
  it("unknown codes get error.unknown", () => {
    expect(apiErrorText("what_is_this", "en")).toBe(strings["error.unknown"].en);
    expect(apiErrorText(undefined, "th")).toBe(strings["error.unknown"].th);
  });
});
