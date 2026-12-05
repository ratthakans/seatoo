import { beforeEach, describe, expect, it, vi } from "vitest";
import { seaLevel, seasonOf } from "@seatoo/domain/sea";
import { routeById } from "@seatoo/domain/routes";
import { _resetSeaCache, marineUrl, parseMarine, seaReport } from "./sea";

describe("sea rules", () => {
  it("maps wave height to a level", () => {
    expect(seaLevel(0.4)).toBe("calm");
    expect(seaLevel(1.0)).toBe("moderate");
    expect(seaLevel(2.3)).toBe("rough");
  });
  it("knows the Andaman seasons", () => {
    expect(seasonOf(1)).toBe("high");
    expect(seasonOf(5)).toBe("shoulder");
    expect(seasonOf(7)).toBe("monsoon");
    expect(seasonOf(10)).toBe("shoulder");
    expect(seasonOf(12)).toBe("high");
  });
});

describe("sea forecast", () => {
  beforeEach(() => _resetSeaCache());

  it("asks Open-Meteo for Koh Lipe, 3 days, Bangkok time", () => {
    const u = new URL(marineUrl());
    expect(u.host).toBe("marine-api.open-meteo.com");
    expect(u.searchParams.get("daily")).toBe("wave_height_max");
    expect(u.searchParams.get("forecast_days")).toBe("3");
  });

  it("parses days and skips missing values", () => {
    const days = parseMarine({ daily: { time: ["2026-12-04", "2026-12-05", "2026-12-06"], wave_height_max: [0.62, null, 2.14] } });
    expect(days).toEqual([
      { date: "2026-12-04", waveHeightMaxM: 0.6, level: "calm" },
      { date: "2026-12-06", waveHeightMaxM: 2.1, level: "rough" },
    ]);
  });

  it("returns no days (not an error) when the API fails", async () => {
    const f = vi.fn().mockRejectedValue(new Error("down"));
    const r = await seaReport(f as unknown as typeof fetch);
    expect(r.days).toEqual([]);
    expect(["high", "shoulder", "monsoon"]).toContain(r.season);
  });

  it("caches a good answer", async () => {
    const body = { daily: { time: ["2026-12-04"], wave_height_max: [0.5] } };
    const f = vi.fn().mockResolvedValue({ ok: true, json: async () => body });
    await seaReport(f as unknown as typeof fetch, 1000);
    await seaReport(f as unknown as typeof fetch, 2000);
    expect(f).toHaveBeenCalledTimes(1);
  });

  it("forecasts per island and keeps a separate cache per island (I-1)", async () => {
    const body = { daily: { time: ["2026-12-04"], wave_height_max: [1.2] } };
    const f = vi.fn().mockResolvedValue({ ok: true, json: async () => body });
    const tao = routeById("tao")!;
    const r = await seaReport(f as unknown as typeof fetch, 5000, tao);
    expect(r.route).toBe("tao");
    expect(r.days[0].level).toBe("moderate");
    expect(new URL(f.mock.calls[0][0]).searchParams.get("latitude")).toBe(String(tao.seaCoords.latitude));
    await seaReport(f as unknown as typeof fetch, 6000, routeById("kood")!);
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("Gulf islands have their own monsoon (Nov–Dec)", () => {
    expect(seasonOf(12, "gulf")).toBe("monsoon");
    expect(seasonOf(7, "gulf")).toBe("high");
    expect(seasonOf(7, "east")).toBe("monsoon");
  });
});
