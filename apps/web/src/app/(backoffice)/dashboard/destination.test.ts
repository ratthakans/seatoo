import { describe, expect, it } from "vitest";
import { dashboardDestination } from "./destination";

describe("dashboardDestination", () => {
  it("sends signed-out visitors to /login and back", () => {
    expect(dashboardDestination(null)).toEqual({ redirect: "/login?next=/dashboard" });
  });

  it("sends guests to their trips on the website", () => {
    expect(dashboardDestination({ role: "traveler" })).toEqual({ redirect: "/account" });
    expect(dashboardDestination({ role: "traveler" }, "admin")).toEqual({ redirect: "/account" });
  });

  it("shows partners and staff their own view and ignores ?view=", () => {
    expect(dashboardDestination({ role: "pier" }, "admin")).toEqual({ view: "pier", support: false });
    expect(dashboardDestination({ role: "resort" })).toEqual({ view: "resort", support: false });
    expect(dashboardDestination({ role: "driver" })).toEqual({ view: "driver", support: false });
  });

  it("lets admin open partner views for support, but not the guest view or cut portals", () => {
    expect(dashboardDestination({ role: "admin" })).toEqual({ view: "admin", support: false });
    expect(dashboardDestination({ role: "admin" }, "pier")).toEqual({ view: "pier", support: true });
    expect(dashboardDestination({ role: "admin" }, "resort")).toEqual({ view: "resort", support: true });
    expect(dashboardDestination({ role: "admin" }, "driver")).toEqual({ view: "driver", support: true });
    expect(dashboardDestination({ role: "admin" }, "traveler")).toEqual({ view: "admin", support: false });
    expect(dashboardDestination({ role: "admin" }, "nonsense")).toEqual({ view: "admin", support: false });
    for (const cut of ["captain", "shop", "brand"]) {
      expect(dashboardDestination({ role: "admin" }, cut)).toEqual({ view: "admin", support: false });
    }
  });

  it("gives an account with a role that has no Backoffice view the no-access screen, never a redirect loop", () => {
    // captain / shop / brand were removed in X-2; an old database row could still carry one.
    for (const role of ["captain", "shop", "brand", "something_new"]) {
      expect(dashboardDestination({ role })).toEqual({ noAccess: true });
      expect(dashboardDestination({ role }, "admin")).toEqual({ noAccess: true });
    }
  });
});
