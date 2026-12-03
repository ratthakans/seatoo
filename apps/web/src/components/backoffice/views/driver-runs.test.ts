import { describe, expect, it } from "vitest";
import { strings } from "@seatoo/design-tokens";
import { driverRunsUrl, guaranteeStatusText, splitRuns, type DriverRun } from "./driver-runs";

const run = (direction: DriverRun["direction"], boat: string | null): DriverRun => ({
  direction,
  date: "2026-12-03",
  boat,
  pax: 2,
  bookings: [],
});

describe("driver runs", () => {
  it("asks the API for one date", () => {
    expect(driverRunsUrl("2026-12-03")).toBe("/api/v1/driver/runs?date=2026-12-03");
  });

  it("shows runs to the pier first by boat, then runs to the airport with an unchosen boat last", () => {
    const { toPier, toAirport } = splitRuns([
      run("to_airport", null),
      run("to_pier", "13:30"),
      run("to_airport", "09:00"),
      run("to_pier", "11:30"),
    ]);
    expect(toPier.map((r) => r.boat)).toEqual(["11:30", "13:30"]);
    expect(toAirport.map((r) => r.boat)).toEqual(["09:00", null]);
  });

  it("uses the token word for a guarantee status, nothing for none or unknown", () => {
    expect(guaranteeStatusText("at_risk", "th")).toBe(strings["guarantee.at_risk"].th);
    expect(guaranteeStatusText(null, "en")).toBeNull();
    expect(guaranteeStatusText("made_up", "en")).toBeNull();
  });
});
