import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

// Throwaway database: must be set before db.ts is loaded.
process.env.SEATOO_DB_DIR = mkdtempSync(join(tmpdir(), "seatoo-test-"));
let accounts: typeof import("./accounts");
let leads: typeof import("./leads");

beforeAll(async () => {
  accounts = await import("./accounts");
  leads = await import("./leads");
});

describe("accounts (S-3)", () => {
  it("creates a Host and can remove partner access", () => {
    const u = accounts.setUserRole({ phone: "089-111-2222", name: "Host A", role: "pier" });
    expect(u.role).toBe("pier");
    expect(accounts.listStaff().some((s) => s.id === u.id)).toBe(true);
    expect(accounts.setUserRole({ phone: "0891112222", role: "traveler" }).role).toBe("traveler");
  });

  it("never grants or changes admin", () => {
    expect(() => accounts.setUserRole({ phone: "0891112223", role: "admin" })).toThrow("invalid_role");
    expect(() => accounts.setUserRole({ phone: "0800000000", role: "pier" })).toThrow("cannot_change_admin");
  });

  it("approving a lead creates the resort login", () => {
    const lead = leads.createPartnerLead({ resort: "Sea Breeze", contact: "Khun A", email: "a@example.com", phone: "0893334444" })!;
    expect(() => accounts.updatePartnerLead(lead.id, { status: "approved" })).toThrow("invalid_resort_slug");
    const saved = accounts.updatePartnerLead(lead.id, { status: "approved", resortSlug: "sea-breeze" });
    expect(saved.status).toBe("approved");
    expect(saved.resortSlug).toBe("sea-breeze");
    const user = accounts.listStaff().find((s) => s.id === saved.userId);
    expect(user?.role).toBe("resort");
  });
});
