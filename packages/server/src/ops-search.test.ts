import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { ConciergeBooking } from "@seatoo/domain/concierge";

// Throwaway database: must be set before db.ts is loaded.
process.env.SEATOO_DB_DIR = mkdtempSync(join(tmpdir(), "seatoo-search-"));
let bookings: typeof import("./bookings");

function bk(code: string, date: string, over: Partial<ConciergeBooking> = {}): ConciergeBooking {
  return {
    code,
    productId: "hdy-lipe-roundtrip",
    createdAt: "2099-01-01T00:00:00.000Z",
    status: "confirmed",
    source: { type: "direct" },
    contact: { name: `Guest ${code}`, phone: "0899999999" },
    passengers: [{ fullName: "Somchai Jaidee", idNumber: "X1", nationality: "TH" }],
    pdpaAcceptedAt: "2099-01-01T00:00:00.000Z",
    date,
    flight: { code: "FD3102", scheduledArrival: "08:05" },
    boat: "13:30",
    cutoff: "09:15",
    returnDate: date.replace(/-(\d\d)$/, (_, d) => `-${String(Number(d) + 3).padStart(2, "0")}`),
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
  const db = await import("./db");
  bookings = await import("./bookings");
  await db.mutateDb((d) => {
    d.bookings.push(
      bk("SQ1", "2099-05-01", { contact: { name: "Emma Stone", phone: "+66 81 234 5678" } }),
      bk("SQ2", "2099-05-10", { contact: { name: "Liam", phone: "0899999999", whatsapp: "+44 7700 900123" } }),
      bk("SQ3", "2099-05-20", { passengers: [{ fullName: "Anna Müller", idNumber: "P1", nationality: "INTL" }] }),
      bk("SQ4", "2099-05-25", { status: "cancelled" }),
    );
  });
});

const codes = async (q: Parameters<typeof bookings.listOpsBookings>[0]) => (await bookings.listOpsBookings(q)).map((r) => r.booking.code);

describe("ops booking search (P-22)", () => {
  it("finds by code, contact name and passenger name, any case", async () => {
    expect(await codes({ q: "sq3" })).toEqual(["SQ3"]);
    expect(await codes({ q: "emma" })).toEqual(["SQ1"]);
    expect(await codes({ q: "MÜLLER" })).toEqual(["SQ3"]);
  });

  it("finds by phone in any format, WhatsApp too; needs 4+ digits", async () => {
    expect(await codes({ q: "0812345678" })).toEqual(["SQ1"]);
    expect(await codes({ q: "+66812345678" })).toEqual(["SQ1"]);
    expect(await codes({ q: "081 234" })).toEqual(["SQ1"]);
    expect(await codes({ q: "7700 900" })).toEqual(["SQ2"]);
    expect(await codes({ q: "08" })).toEqual([]);
  });

  it("from keeps trips not finished yet; status and limit narrow it; limit keeps the latest", async () => {
    expect(await codes({ from: "2099-05-12" })).toEqual(["SQ2", "SQ3", "SQ4"]); // SQ2 returns on the 13th
    expect(await codes({ from: "2099-05-12", status: "confirmed" })).toEqual(["SQ2", "SQ3"]);
    expect(await codes({ limit: 2 })).toEqual(["SQ3", "SQ4"]);
    expect(await codes({ q: "guest", status: "cancelled" })).toEqual(["SQ4"]);
  });
});
