import { describe, expect, it } from "vitest";
import { DEFAULT_ROUTE, ROUTES, isRouteId, parseRoute, routeById, zoneById } from "./routes";

describe("island routes & zones (I-1 / v10.2)", () => {
  it("has Koh Lipe live and wave-2 islands (including Koh Chang) coming soon", () => {
    expect(ROUTES.filter((r) => r.status === "live").map((r) => r.id)).toEqual(["lipe"]);
    expect(ROUTES.filter((r) => r.wave === 2).map((r) => r.id)).toEqual(["phangan", "tao", "kood", "mak", "phiphi", "yaonoi"]);
    expect(ROUTES.filter((r) => r.status === "info").map((r) => r.id)).toEqual(["chang"]);
    expect(ROUTES.filter((r) => r.status === "soon").every((r) => r.wave === 2)).toBe(true);
    expect(DEFAULT_ROUTE).toBe("lipe");
  });

  it("every route and its island zones are complete in TH and EN", () => {
    for (const r of ROUTES) {
      for (const t of [r.island, r.province, r.pier, r.summary, ...r.airports.map((a) => a.name)]) {
        expect(t.th.trim()).not.toBe("");
        expect(t.en.trim()).not.toBe("");
      }
      expect(r.airports.length).toBeGreaterThan(0);
      expect(r.airports.every((a) => /^[A-Z]{3}$/.test(a.code))).toBe(true);
      expect(r.zones.length).toBeGreaterThanOrEqual(2);
      for (const z of r.zones) {
        expect(z.id.trim()).not.toBe("");
        expect(z.name.th.trim()).not.toBe("");
        expect(z.name.en.trim()).not.toBe("");
        expect(z.vibe.th.trim()).not.toBe("");
        expect(z.vibe.en.trim()).not.toBe("");
      }
      expect(new Set(r.zones.map((z) => z.id)).size).toBe(r.zones.length);
    }
    expect(new Set(ROUTES.map((r) => r.id)).size).toBe(ROUTES.length);
    expect(zoneById("lipe", "pattaya")?.name.th).toBe("หาดพัทยา");
    expect(zoneById("chang", "kai-bae")?.name.th).toBe("หาดไก่แบ้");
    expect(zoneById("chang", "white-sand")?.name.th).toBe("หาดทรายขาว");
  });

  it("parses ?route=: missing → Koh Lipe, unknown → null", () => {
    expect(parseRoute(null)?.id).toBe("lipe");
    expect(parseRoute("")?.id).toBe("lipe");
    expect(parseRoute("chang")?.id).toBe("chang");
    expect(parseRoute("tao")?.id).toBe("tao");
    expect(parseRoute("samui")).toBeNull();
    expect(isRouteId("kood")).toBe(true);
    expect(isRouteId("chang")).toBe(true);
    expect(isRouteId("x")).toBe(false);
    expect(routeById("mak")?.region).toBe("east");
  });
});
