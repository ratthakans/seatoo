import { describe, expect, it } from "vitest";
import { RETURN_FLIGHTS } from "@seatoo/domain/schedule";
import {
  RETURN_BOATS,
  canChooseReturnBoat,
  returnBoatNeededSoon,
  earliestFlight,
  flightsForBoat,
  returnBoatFlightCodes,
  returnBoatHint,
} from "./return-boat";

describe("return boat hints (B-2)", () => {
  it("offers the three boats leaving Koh Lipe", () => {
    expect([...RETURN_BOATS]).toEqual(["09:30", "11:30", "13:30"]);
  });

  it("earliest flight per boat comes from the public timetable (v8.0 inbound cutoff)", () => {
    expect(earliestFlight("09:30")).toBe("15:45");
    expect(earliestFlight("11:30")).toBe("18:05");
    expect(earliestFlight("13:30")).toBe("19:30");
    expect(earliestFlight("23:00")).toBeNull();
  });

  it("an earlier boat fits every flight a later boat fits", () => {
    expect(flightsForBoat("09:30")).toHaveLength(RETURN_FLIGHTS.length);
    expect(returnBoatFlightCodes("13:30")).toBe("TG266 · FD3115");
    expect(returnBoatFlightCodes("11:30")).toBe("DD507 · TG266 · FD3115");
  });

  it("hint text in both languages", () => {
    expect(returnBoatHint("11:30", "en")).toBe("Fits flights from HDY at 18:05 or later");
    expect(returnBoatHint("11:30", "th")).toBe("ทันเที่ยวบินออกจากหาดใหญ่ 18:05 เป็นต้นไป");
    expect(returnBoatHint("23:00", "en")).toBe("No return flight fits this boat");
  });

  it("only bookings that haven't come home yet can pick a boat — including guests already on Koh Lipe (P-18)", () => {
    const today = "2026-12-03";
    expect(canChooseReturnBoat({ status: "pending_payment", returnDate: "2026-12-06" }, today)).toBe(true);
    expect(canChooseReturnBoat({ status: "confirmed", returnDate: today }, today)).toBe(true);
    expect(canChooseReturnBoat({ status: "confirmed", returnDate: "2026-12-02" }, today)).toBe(false);
    expect(canChooseReturnBoat({ status: "cancelled", returnDate: "2026-12-06" }, today)).toBe(false);
    expect(canChooseReturnBoat({ status: "cancelled", returnDate: today }, today)).toBe(false);
    expect(canChooseReturnBoat({ status: "completed", returnDate: "2026-12-06" }, today)).toBe(true);
    expect(canChooseReturnBoat({ status: "completed", returnDate: today }, today)).toBe(true);
    expect(canChooseReturnBoat({ status: "completed", returnDate: "2026-12-02" }, today)).toBe(false);
  });

  it("puts the boat card first for paid guests going home today or tomorrow without a boat (P-18)", () => {
    const today = "2026-12-03";
    expect(returnBoatNeededSoon({ status: "completed", returnDate: today }, today)).toBe(true);
    expect(returnBoatNeededSoon({ status: "completed", returnDate: "2026-12-04", returnBoat: null }, today)).toBe(true);
    expect(returnBoatNeededSoon({ status: "confirmed", returnDate: "2026-12-04" }, today)).toBe(true);
    expect(returnBoatNeededSoon({ status: "completed", returnDate: "2026-12-05" }, today)).toBe(false);
    expect(returnBoatNeededSoon({ status: "completed", returnDate: "2026-12-04", returnBoat: "11:30" }, today)).toBe(false);
    expect(returnBoatNeededSoon({ status: "pending_payment", returnDate: "2026-12-04" }, today)).toBe(false);
    expect(returnBoatNeededSoon({ status: "cancelled", returnDate: "2026-12-04" }, today)).toBe(false);
    expect(returnBoatNeededSoon({ status: "completed", returnDate: "2026-12-02" }, today)).toBe(false);
  });
});
