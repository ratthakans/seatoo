import { describe, expect, it } from "vitest";
import { strings } from "@seatoo/design-tokens";
import { apiErrorText, bookingLabel, caseActionLabel, causeLabel, guaranteeLabel, roleLabel } from "./status";

describe("status words come from the design tokens", () => {
  it("labels guarantee, booking and role", () => {
    expect(guaranteeLabel("at_risk", "en")).toBe(strings["guarantee.at_risk"].en);
    expect(bookingLabel("pending_payment", "th")).toBe(strings["booking.pending_payment"].th);
    expect(roleLabel("pier", "en")).toBe(strings["role.pier"].en);
    expect(roleLabel("captain", "en")).toBe("captain");
  });
  it("labels case actions and causes", () => {
    expect(caseActionLabel("rebooked", "en")).toBe(strings["case.to.rebooked"].en);
    expect(causeLabel("flight_delay", "th")).toBe(strings["cause.flight_delay"].th);
  });
});

describe("apiErrorText", () => {
  it("uses the token text for every code the Backoffice can receive", () => {
    const codes = [
      "invalid_resort_slug",
      "forbidden",
      "new_boat_required",
      "invalid_new_boat",
      "invalid_new_boat_date",
      "overnight_details_required",
      "case_not_found",
      "phone_required",
      "invalid_role",
      "invalid_status",
      "invalid_json",
      "invalid_transition",
      "overnight_over_cap",
      "cannot_change_admin",
    ];
    for (const code of codes) {
      expect(`error.${code}` in strings, code).toBe(true);
      expect(apiErrorText(code, "en")).toBe((strings as Record<string, { en: string }>)[`error.${code}`].en);
    }
  });
  it("maps the client's own offline code to error.network", () => {
    expect(apiErrorText("offline", "en")).toBe(strings["error.network"].en);
  });
  it("unknown codes get error.unknown", () => {
    expect(apiErrorText("what_is_this", "en")).toBe(strings["error.unknown"].en);
    expect(apiErrorText(undefined, "th")).toBe(strings["error.unknown"].th);
  });
});
