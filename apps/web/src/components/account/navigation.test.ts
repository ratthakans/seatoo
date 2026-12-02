import { describe, expect, it } from "vitest";
import { afterSignIn, homeFor, loginHref, safeNext } from "./navigation";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/account")).toBe("/account");
    expect(safeNext("/booking/SE123?x=1#t")).toBe("/booking/SE123?x=1#t");
  });

  it("rejects other sites and tricks", () => {
    for (const bad of [
      undefined,
      null,
      "",
      "account",
      "https://evil.example",
      "//evil.example",
      "/\\evil.example",
      "/\\/evil.example",
      "/ok\nLocation: x",
      "javascript:alert(1)",
    ]) {
      expect(safeNext(bad)).toBeUndefined();
    }
  });

  it("does not loop back to sign-in pages", () => {
    expect(safeNext("/login")).toBeUndefined();
    expect(safeNext("/login?next=/account")).toBeUndefined();
    expect(safeNext("/register/partner")).toBeUndefined();
    expect(safeNext("/loginx")).toBe("/loginx");
  });
});

describe("homeFor / afterSignIn", () => {
  it("sends guests to /account and partners to /dashboard", () => {
    expect(homeFor("traveler")).toBe("/account");
    for (const r of ["resort", "pier", "driver", "admin"]) expect(homeFor(r)).toBe("/dashboard");
  });

  it("prefers a safe next", () => {
    expect(afterSignIn("/booking/AB12", "traveler")).toBe("/booking/AB12");
    expect(afterSignIn("https://evil.example", "pier")).toBe("/dashboard");
  });
});

describe("loginHref", () => {
  it("encodes a safe next and drops an unsafe one", () => {
    expect(loginHref("/account")).toBe("/login?next=%2Faccount");
    expect(loginHref("//evil.example")).toBe("/login");
    expect(loginHref("/account", "/register")).toBe("/register?next=%2Faccount");
  });
});
