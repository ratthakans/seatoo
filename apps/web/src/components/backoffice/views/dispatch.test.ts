import { describe, expect, it } from "vitest";
import type { DriverProfile } from "@seatoo/domain/types";
import type { OpsRow } from "./ops-bookings";
import { activeDrivers, chosenDriverId, defaultVanTime, dispatchPreview, dispatchQueue, isVanTime } from "./dispatch";

const driver = (id: string, active = true): DriverProfile => ({
  id,
  name: `Driver ${id}`,
  phone: "0800000000",
  vanPlate: `กข ${id}`,
  vehicle: "van",
  active,
});

function row(code: string, status: string, date: string, arrival = "08:00", extra: Partial<OpsRow["booking"]> = {}): OpsRow {
  return {
    booking: {
      code,
      status,
      date,
      contact: { name: `Guest ${code}`, phone: "+66811111111" },
      flight: { code: "FD3102", scheduledArrival: arrival },
      ...extra,
    } as unknown as OpsRow["booking"],
    trip: { boat: "11:30", date, guarantee: null },
  };
}

const TODAY = "2026-12-09";
const TOMORROW = "2026-12-10";

describe("defaultVanTime", () => {
  it("adds 45 minutes to the flight arrival", () => {
    expect(defaultVanTime("08:05")).toBe("08:50");
    expect(defaultVanTime("23:30")).toBe("00:15");
    expect(defaultVanTime("soon")).toBe("soon");
  });
});

describe("activeDrivers (R-3)", () => {
  it("hides inactive drivers", () => {
    expect(activeDrivers([driver("a"), driver("b", false)]).map((d) => d.id)).toEqual(["a"]);
  });
});

describe("chosenDriverId (R-3: no default driver)", () => {
  const drivers = [driver("a"), driver("b", false)];
  it("is empty when nothing was picked and the booking has no driver", () => {
    expect(chosenDriverId(undefined, undefined, drivers)).toBe("");
  });
  it("keeps the booking's current driver only if still active", () => {
    expect(chosenDriverId(undefined, "a", drivers)).toBe("a");
    expect(chosenDriverId(undefined, "b", drivers)).toBe("");
  });
  it("uses what ops picked (even empty)", () => {
    expect(chosenDriverId("", "a", drivers)).toBe("");
    expect(chosenDriverId("a", undefined, drivers)).toBe("a");
  });
});

describe("dispatchQueue (R-3)", () => {
  const rows = [
    row("PAST", "confirmed", "2026-12-08"),
    row("DONE", "completed", TODAY),
    row("UNPAID", "pending_payment", TODAY),
    row("T2", "confirmed", TODAY, "10:00"),
    row("T1", "confirmed", TODAY, "07:00"),
    row("TM", "confirmed", TOMORROW),
    row("LATER", "confirmed", "2026-12-20"),
  ];
  it("today = confirmed trips today, earliest flight first", () => {
    expect(dispatchQueue(rows, "today", TODAY, TOMORROW).map((r) => r.booking.code)).toEqual(["T1", "T2"]);
  });
  it("tomorrow", () => {
    expect(dispatchQueue(rows, "tomorrow", TODAY, TOMORROW).map((r) => r.booking.code)).toEqual(["TM"]);
  });
  it("upcoming = today and later, never past, completed or unpaid", () => {
    expect(dispatchQueue(rows, "upcoming", TODAY, TOMORROW).map((r) => r.booking.code)).toEqual(["T1", "T2", "TM", "LATER"]);
  });
});

describe("dispatchPreview (R-3)", () => {
  it("shows exactly the driver, plate, time and Gate 4 the guest will get", () => {
    const p = dispatchPreview(row("X", "confirmed", TODAY), driver("a"), " 08:45 ");
    expect(p).toEqual({
      guestName: "Guest X",
      sendTo: "+66811111111",
      driverName: "Driver a",
      vanPlate: "กข a",
      vanTime: "08:45",
      pickupPoint: "Gate 4",
    });
  });
  it("sends to WhatsApp when the guest gave one", () => {
    const r = row("Y", "confirmed", TODAY, "08:00", {
      contact: { name: "Y", phone: "+66811111111", whatsapp: "+66822222222" },
    } as Partial<OpsRow["booking"]>);
    expect(dispatchPreview(r, driver("a"), "09:00").sendTo).toBe("+66822222222");
  });
});

describe("isVanTime", () => {
  it("accepts HH:MM only", () => {
    expect(isVanTime("08:50")).toBe(true);
    expect(isVanTime("8:50")).toBe(true);
    expect(isVanTime("24:00")).toBe(false);
    expect(isVanTime("soon")).toBe(false);
  });
});
