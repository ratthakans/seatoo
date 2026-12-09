import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { beforeEach, describe, expect, it } from "vitest";

process.env.SEATOO_DB_DIR = fs.mkdtempSync(path.join(os.tmpdir(), "seatoo-wl-"));
const { resetDbCacheForTests } = await import("./db");
const { joinWaitlist, waitlistReport } = await import("./waitlist");

describe("island waitlist (I-2)", () => {
  beforeEach(() => {
    fs.rmSync(path.join(process.env.SEATOO_DB_DIR!, "seatoo-db.json"), { force: true });
    resetDbCacheForTests();
  });

  it("stores one entry per island + contact and counts per island", async () => {
    const a = await joinWaitlist({ route: "kood", phone: "081-234-5678", consent: true, lang: "en", source: "islands/kood" });
    expect(a).toMatchObject({ route: "kood", phone: "0812345678", lang: "en", source: "islands/kood" });
    const again = await joinWaitlist({ route: "kood", phone: "0812345678", consent: true });
    expect(again?.id).toBe(a?.id);
    await joinWaitlist({ route: "kood", email: "A@b.co", consent: true });
    await joinWaitlist({ route: "tao", phone: "0812345678", consent: true });
    const { entries, counts } = await waitlistReport();
    expect(entries).toHaveLength(3);
    expect(counts).toMatchObject({ kood: 2, tao: 1, phangan: 0 });
    expect(counts.lipe).toBeUndefined();
    expect(counts.chang).toBeUndefined();
  });

  it("refuses bad input", async () => {
    await expect(joinWaitlist({ route: "samui", phone: "0812345678", consent: true })).rejects.toMatchObject({ code: "unknown_route" });
    await expect(joinWaitlist({ route: "chang", phone: "0812345678", consent: true })).rejects.toMatchObject({
      code: "waitlist_closed",
      status: 409,
    });
    await expect(joinWaitlist({ route: "lipe", phone: "0812345678", consent: true })).rejects.toMatchObject({
      code: "route_is_live",
      status: 409,
    });
    await expect(joinWaitlist({ route: "tao", phone: "0812345678" })).rejects.toMatchObject({ code: "consent_required" });
    await expect(joinWaitlist({ route: "tao", phone: "12", email: "nope", consent: true })).rejects.toMatchObject({
      code: "contact_required",
    });
  });

  it("persists waitlist entries across file DB reload", async () => {
    await joinWaitlist({ route: "phiphi", email: "persist@example.com", consent: true });
    resetDbCacheForTests();
    const { entries, counts } = await waitlistReport();
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ route: "phiphi", email: "persist@example.com" });
    expect(counts.phiphi).toBe(1);
  });

  it("honeypot stores nothing", async () => {
    expect(await joinWaitlist({ route: "tao", phone: "0812345678", consent: true, website: "x" })).toBeNull();
    expect((await waitlistReport()).entries).toHaveLength(0);
  });
});

describe("booking routes (I-1)", () => {
  it("only live routes can be booked; missing = Koh Lipe", async () => {
    const { requireLiveRoute } = await import("./bookings");
    expect(requireLiveRoute(undefined)).toBe("lipe");
    expect(requireLiveRoute("lipe")).toBe("lipe");
    expect(() => requireLiveRoute("kood")).toThrow(expect.objectContaining({ code: "route_not_live", status: 409 }));
    expect(() => requireLiveRoute("samui")).toThrow(expect.objectContaining({ code: "unknown_route" }));
  });
});
