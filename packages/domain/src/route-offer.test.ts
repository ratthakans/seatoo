import { describe, expect, it } from "vitest";
import { OVERNIGHT_CAP_PER_ROOM } from "./guarantee";
import { highSeasonMonths, publicRoutes } from "./route-offer";
import { ROUTES } from "./routes";
import { seasonOf } from "./sea";

describe("GET /routes payload (W6-API)", () => {
  const routes = publicRoutes();

  it("covers every route, in the same order", () => {
    expect(routes.map((r) => r.id)).toEqual(ROUTES.map((r) => r.id));
  });

  it("only live routes carry an offer — Koh Lipe with the guarantee room cap", () => {
    const lipe = routes.find((r) => r.id === "lipe")!;
    expect(lipe.status).toBe("live");
    expect(lipe.offer).toMatchObject({
      overnightCapThb: 1500,
      priceThb: expect.any(Number),
      vanMin: expect.any(Number),
      boatMin: expect.any(Number),
    });
    expect(lipe.offer!.overnightCapThb).toBe(OVERNIGHT_CAP_PER_ROOM);
    for (const r of routes.filter((r) => r.status !== "live")) expect(r.offer).toBeNull();
  });

  it("high season comes from seasonOf (Andaman = Nov–Apr)", () => {
    expect(highSeasonMonths("andaman")).toEqual([1, 2, 3, 4, 11, 12]);
    for (const r of routes) {
      expect(r.highSeasonMonths).toEqual(Array.from({ length: 12 }, (_, i) => i + 1).filter((m) => seasonOf(m, r.region) === "high"));
    }
  });
});
