import { afterEach, describe, expect, it, vi } from "vitest";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { RETURN_BOATS } from "@seatoo/domain/schedule";
import {
  applyConfirmed,
  bangkokDate,
  postReturnBoat,
  returnBoatOptions,
  returnRowState,
  returnStateLabel,
  returnsSummaryText,
  reminderFailedLabel,
  whatsappHref,
  type ReturnsResponse,
} from "./returns";

const booking = (code: string, pax: number, extra: Partial<ConciergeBooking> = {}) =>
  ({ code, quote: { pax }, ...extra }) as unknown as ConciergeBooking;

describe("P-18 · return row state", () => {
  it("no boat → unchosen", () => {
    expect(returnRowState({})).toEqual({ boat: null, state: "unchosen", confirmedBy: null, reminderFailed: false });
  });

  it("boat picked by the guest, nobody confirmed → unconfirmed", () => {
    expect(returnRowState({ returnBoat: "11:30" })).toMatchObject({ boat: "11:30", state: "unconfirmed", confirmedBy: null });
  });

  it("confirmed by a Host → confirmed + by whom", () => {
    const s = returnRowState({ returnBoat: "09:30", returnConfirmed: { at: "2026-12-03T03:00:00Z", by: "Mind" } });
    expect(s).toMatchObject({ boat: "09:30", state: "confirmed", confirmedBy: "Mind" });
  });

  it("reminder failed only when sent === false (not when no reminder yet)", () => {
    expect(returnRowState({ returnReminder: { at: "x", sent: false, template: "return_boat_choose" } }).reminderFailed).toBe(true);
    expect(returnRowState({ returnReminder: { at: "x", sent: true, template: "return_pickup_24h" } }).reminderFailed).toBe(false);
    expect(returnRowState({}).reminderFailed).toBe(false);
  });

  it("words come from design tokens", () => {
    expect(returnStateLabel("unchosen", "en")).toBe("No boat yet");
    expect(returnStateLabel("confirmed", "th")).toBe("ยืนยันกับแขกแล้ว");
    expect(reminderFailedLabel("en")).toMatch(/call the guest/);
  });
});

describe("P-18 · summary text", () => {
  const s = { bookings: 3, pax: 7, unchosen: 1, unconfirmed: 2 };
  it("EN", () => expect(returnsSummaryText(s, "en")).toBe("3 bookings · 7 pax · 1 no boat yet · 2 not confirmed"));
  it("EN singular", () => expect(returnsSummaryText({ ...s, bookings: 1 }, "en")).toMatch(/^1 booking ·/));
  it("TH", () => expect(returnsSummaryText(s, "th")).toBe("3 การจอง · 7 ท่าน · ยังไม่เลือกรอบ 1 · รอยืนยัน 2"));
});

describe("P-18 · Bangkok dates", () => {
  it("tomorrow in Bangkok, even late evening UTC", () => {
    // 2026-12-03 18:30 UTC = 2026-12-04 01:30 in Bangkok.
    const now = new Date("2026-12-03T18:30:00Z");
    expect(bangkokDate(0, now)).toBe("2026-12-04");
    expect(bangkokDate(1, now)).toBe("2026-12-05");
  });

  it("crosses month and year ends", () => {
    expect(bangkokDate(1, new Date("2026-12-31T05:00:00Z"))).toBe("2027-01-01");
  });
});

describe("P-18 · contact links", () => {
  it("Thai local number → wa.me/66…", () => expect(whatsappHref("081-234-5678")).toBe("https://wa.me/66812345678"));
  it("+66 number kept", () => expect(whatsappHref("+66 81 234 5678")).toBe("https://wa.me/66812345678"));
  it("international number kept", () => expect(whatsappHref("+44 7700 900123")).toBe("https://wa.me/447700900123"));
  it("empty → null", () => {
    expect(whatsappHref("")).toBeNull();
    expect(whatsappHref(undefined)).toBeNull();
  });
});

describe("P-18 · boat options", () => {
  it("one option per return boat from the timetable, each with flights it makes", () => {
    const opts = returnBoatOptions();
    expect(opts.map((o) => o.boat)).toEqual([...RETURN_BOATS]);
    for (const o of opts) expect(o.flights.length).toBeGreaterThan(0);
    // An earlier boat makes at least as many flights as a later one.
    expect(opts[0].flights.length).toBeGreaterThanOrEqual(opts[opts.length - 1].flights.length);
  });
});

describe("P-18 · confirm", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("replaces the row in place and recounts the summary", () => {
    const data: ReturnsResponse = {
      date: "2026-12-04",
      bookings: [booking("ST-A", 2, { returnBoat: "09:30" }), booking("ST-B", 3)],
      summary: { bookings: 2, pax: 5, unchosen: 1, unconfirmed: 1 },
    };
    const next = applyConfirmed(data, booking("ST-B", 3, { returnBoat: "11:30", returnConfirmed: { at: "x", by: "Mind" } }));
    expect(next.bookings.map((b) => b.code)).toEqual(["ST-A", "ST-B"]);
    expect(next.bookings[1].returnBoat).toBe("11:30");
    expect(next.summary).toEqual({ bookings: 2, pax: 5, unchosen: 0, unconfirmed: 1 });
  });

  it("POSTs the boat and returns the server error code", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, json: async () => ({ error: "booking_closed" }) });
    vi.stubGlobal("fetch", fetchMock);
    const r = await postReturnBoat("ST-A", "11:30");
    expect(r).toEqual({ ok: false, error: "booking_closed" });
    expect(fetchMock.mock.calls[0][0]).toBe("/api/v1/ops/bookings/ST-A/return-boat");
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ returnBoat: "11:30" });
  });

  it("network failure → offline", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("down")));
    expect(await postReturnBoat("ST-A", "11:30")).toEqual({ ok: false, error: "offline" });
  });
});
