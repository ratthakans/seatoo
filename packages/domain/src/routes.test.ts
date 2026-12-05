import { describe, expect, it } from "vitest";
import { DEFAULT_ROUTE, ROUTES, isRouteId, parseRoute, routeById } from "./routes";

describe("island routes (I-1)", () => {
  it("has Koh Lipe live and the six wave-2 islands coming soon", () => {
    expect(ROUTES.filter((r) => r.status === "live").map((r) => r.id)).toEqual(["lipe"]);
    expect(ROUTES.filter((r) => r.wave === 2).map((r) => r.id)).toEqual(["phangan", "tao", "kood", "mak", "phiphi", "yaonoi"]);
    expect(DEFAULT_ROUTE).toBe("lipe");
  });

  it("every route is complete in TH and EN", () => {
    for (const r of ROUTES) {
      for (const t of [r.island, r.province, r.pier, r.summary, ...r.airports.map((a) => a.name)]) {
        expect(t.th.trim()).not.toBe("");
        expect(t.en.trim()).not.toBe("");
      }
      expect(r.airports.length).toBeGreaterThan(0);
      expect(r.airports.every((a) => /^[A-Z]{3}$/.test(a.code))).toBe(true);
    }
    expect(new Set(ROUTES.map((r) => r.id)).size).toBe(ROUTES.length);
  });

  it("parses ?route=: missing → Koh Lipe, unknown → null", () => {
    expect(parseRoute(null)?.id).toBe("lipe");
    expect(parseRoute("")?.id).toBe("lipe");
    expect(parseRoute("tao")?.id).toBe("tao");
    expect(parseRoute("samui")).toBeNull();
    expect(isRouteId("kood")).toBe(true);
    expect(isRouteId("x")).toBe(false);
    expect(routeById("mak")?.region).toBe("east");
  });
});
