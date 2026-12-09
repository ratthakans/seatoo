import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import type { ConciergeBooking } from "@seatoo/domain/concierge";

process.env.SEATOO_DB_DIR = mkdtempSync(join(tmpdir(), "seatoo-privacy-"));
let db: typeof import("./db");
let privacy: typeof import("./privacy");

const bk = (code: string, date: string, returnDate: string) =>
  ({
    code,
    createdAt: `${date}T00:00:00.000Z`,
    status: "completed",
    passengers: [{ fullName: "A", idNumber: "AB1234567", nationality: "INTL" }],
    date,
    returnDate,
  }) as unknown as ConciergeBooking;

beforeAll(async () => {
  db = await import("./db");
  privacy = await import("./privacy");
  await db.mutateDb((d) => {
    d.bookings.push(bk("OLD", "2099-01-01", "2099-01-05"), bk("EDGE", "2099-01-01", "2099-01-06"), bk("NEW", "2099-03-01", "2099-03-05"));
    return d;
  });
});

describe("PDPA retention: mask IDs 90 days after the trip", () => {
  it("masks only trips that ended 90+ days ago, keeps the last 4, and is safe to run again", async () => {
    const day = "2099-04-05"; // 90 days after 2099-01-05
    expect(await privacy.purgeOldIds(day)).toMatchObject({ bookings: 1 });
    const byCode = Object.fromEntries((await db.readDb()).bookings.map((b) => [b.code, b]));
    expect(byCode.OLD.passengers[0].idNumber).toBe("•••••4567");
    expect(byCode.OLD.idsPurgedAt).toBeTruthy();
    expect(byCode.EDGE.passengers[0].idNumber).toBe("AB1234567");
    expect(byCode.NEW.passengers[0].idNumber).toBe("AB1234567");
    expect(await privacy.purgeOldIds(day)).toMatchObject({ bookings: 0 });
    expect((await db.readDb()).bookings.find((b) => b.code === "OLD")!.passengers[0].idNumber).toBe("•••••4567");
  });
});
