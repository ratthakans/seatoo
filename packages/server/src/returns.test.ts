import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import type { ConciergeBooking } from "@seatoo/domain/concierge";

// Throwaway database: must be set before db.ts is loaded.
process.env.SEATOO_DB_DIR = mkdtempSync(join(tmpdir(), "seatoo-returns-"));
let db: typeof import("./db");
let returns: typeof import("./returns");
let bookings: typeof import("./bookings");

const BACK = "2099-03-10";
/** 10:00 Bangkok the day before BACK. */
const DAY_BEFORE = new Date("2099-03-09T03:00:00Z");

function bk(code: string, over: Partial<ConciergeBooking> = {}): ConciergeBooking {
  return {
    code,
    productId: "hdy-lipe-roundtrip",
    createdAt: "2099-03-01T00:00:00.000Z",
    status: "confirmed",
    source: { type: "direct" },
    contact: { name: `Guest ${code}`, phone: "0812345678" },
    passengers: [{ fullName: "A", idNumber: "X1", nationality: "INTL" }],
    pdpaAcceptedAt: "2099-03-01T00:00:00.000Z",
    date: "2099-03-07",
    flight: { code: "FD3102", scheduledArrival: "08:05" },
    boat: "13:30",
    cutoff: "09:15",
    returnDate: BACK,
    quote: {
      productId: "x",
      pax: 1,
      pricePerPerson: 3400,
      total: 3400,
      resortCommission: 0,
      parkFeeDueOnSite: 200,
      estimatedCost: 0,
      estimatedContribution: 0,
    },
    ...over,
  } as ConciergeBooking;
}

beforeAll(async () => {
  db = await import("./db");
  returns = await import("./returns");
  bookings = await import("./bookings");
  await db.mutateDb((d) => {
    d.bookings.push(
      bk("RB1", { returnBoat: "11:30" }),
      bk("RB2", { status: "completed" }), // on the island, no boat yet
      bk("RB3", { returnBoat: "09:30", passengers: [{ fullName: "ก", idNumber: "1", nationality: "TH" }] }),
      bk("RB4", { status: "pending_payment", holdExpiresAt: "2099-12-31T00:00:00.000Z" }),
      bk("RB5", { status: "cancelled" }),
      bk("RB6", { returnDate: "2099-03-11" }),
    );
  });
});

afterEach(() => {
  delete process.env.WHATSAPP_TOKEN;
  delete process.env.WHATSAPP_PHONE_NUMBER_ID;
  vi.unstubAllGlobals();
});

describe("return list and Host confirmation (P-18)", () => {
  it("lists paid guests going back that day, earliest boat first, unchosen last", async () => {
    expect((await returns.returnsOn(BACK)).map((b) => b.code)).toEqual(["RB3", "RB1", "RB2"]);
  });

  it("a Host confirms or sets the boat; closed and bad input are refused", async () => {
    const b = await returns.confirmReturnBoat("rb2", "13:30", "Host Mind");
    expect(b.returnBoat).toBe("13:30");
    expect(b.returnConfirmed?.by).toBe("Host Mind");
    await expect(returns.confirmReturnBoat("RB1", "10:00", "Host")).rejects.toThrow("invalid_return_boat");
    await expect(returns.confirmReturnBoat("RB5", "09:30", "Host")).rejects.toThrow("booking_closed");
    await expect(returns.confirmReturnBoat("NOPE", "09:30", "Host")).rejects.toThrow("not_found");
  });

  it("a guest on the island can still change the boat; a change clears the Host's confirmation", async () => {
    let b = await bookings.setReturnBoat("RB2", "13:30", { phone: "0812345678" });
    expect(b.returnConfirmed).toBeDefined(); // same boat: still confirmed
    b = await bookings.setReturnBoat("RB2", "11:30", { phone: "0812345678" });
    expect(b.status).toBe("completed");
    expect(b.returnConfirmed).toBeUndefined();
  });
});

describe("day-before reminder (P-18)", () => {
  it("without WhatsApp: records not sent, so the Host calls; never repeats", async () => {
    const report = await returns.sendReturnReminders("https://seatoo.co", DAY_BEFORE);
    expect(report.date).toBe(BACK);
    expect(report.sent).toEqual([]);
    expect(report.notSent.sort()).toEqual(["RB1", "RB2", "RB3"]);
    const rb2 = (await db.readDb()).bookings.find((b) => b.code === "RB2")!;
    expect(rb2.returnReminder).toMatchObject({ sent: false, template: "return_pickup_24h" });
    expect((await returns.sendReturnReminders("https://seatoo.co", DAY_BEFORE)).notSent).toEqual([]);
  });

  it("with WhatsApp: the right template, Thai for Thai guests, a pick-a-boat link when none is chosen, once per guest", async () => {
    process.env.WHATSAPP_TOKEN = "t";
    process.env.WHATSAPP_PHONE_NUMBER_ID = "p";
    const sent: { name: string; lang: string; params: string[] }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: { body: string }) => {
        const t = JSON.parse(init.body).template;
        sent.push({ name: t.name, lang: t.language.code, params: t.components[0].parameters.map((p: { text: string }) => p.text) });
        return new Response("{}");
      }),
    );
    await db.mutateDb((d) => {
      d.bookings.push(
        bk("RC1", { returnDate: "2099-04-02", returnBoat: "09:30", passengers: [{ fullName: "ก", idNumber: "1", nationality: "TH" }] }),
        bk("RC2", { returnDate: "2099-04-02" }),
      );
    });
    const now = new Date("2099-04-01T03:00:00Z");
    const [a, b] = await Promise.all([
      returns.sendReturnReminders("https://seatoo.co", now),
      returns.sendReturnReminders("https://seatoo.co", now),
    ]);
    expect([...a.sent, ...b.sent].sort()).toEqual(["RC1", "RC2"]);
    expect(sent).toHaveLength(2);
    const pickup = sent.find((s) => s.name === "seatoo_return_pickup_24h")!;
    expect(pickup.lang).toBe("th");
    expect(pickup.params[2]).toBe("09:30");
    const choose = sent.find((s) => s.name === "seatoo_return_boat_choose")!;
    expect(choose.lang).toBe("en");
    const { guestKey } = await import("./guest-access"); // dynamic: ./db must load after SEATOO_DB_DIR is set
    expect(choose.params[2]).toBe(`https://seatoo.co/booking/RC2?k=${guestKey("RC2")}`); // R-18: the guest's own link carries the key
    expect((await db.readDb()).bookings.find((x) => x.code === "RC1")?.returnReminder?.sent).toBe(true);
  });
});
