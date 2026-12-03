import { describe, expect, it } from "vitest";
import { approveInputError, isValidResortSlug, leadNextStatuses, sortLeads, staffInputError, suggestResortSlug } from "./accounts";

describe("resort slug", () => {
  it("accepts lowercase, digits and dashes", () => {
    expect(isValidResortSlug("sita-beach")).toBe(true);
    expect(isValidResortSlug("a")).toBe(true);
    expect(isValidResortSlug("lipe-2")).toBe(true);
  });
  it("rejects uppercase, spaces, edge dashes and long slugs", () => {
    expect(isValidResortSlug("Sita")).toBe(false);
    expect(isValidResortSlug("sita beach")).toBe(false);
    expect(isValidResortSlug("-sita")).toBe(false);
    expect(isValidResortSlug("sita-")).toBe(false);
    expect(isValidResortSlug("")).toBe(false);
    expect(isValidResortSlug("a".repeat(61))).toBe(false);
  });
  it("suggests a valid slug from a resort name", () => {
    expect(suggestResortSlug("Sita Beach Resort & Spa")).toBe("sita-beach-resort-spa");
    expect(suggestResortSlug("  Café Lipe ")).toBe("cafe-lipe");
    expect(suggestResortSlug("รีสอร์ตหลีเป๊ะ")).toBe("");
    expect(isValidResortSlug(suggestResortSlug("x".repeat(59) + " y"))).toBe(true);
  });
});

describe("staff form", () => {
  it("returns the API code it would get", () => {
    expect(staffInputError({ phone: "081-111-2222", role: "pier" })).toBeNull();
    expect(staffInputError({ phone: "123", role: "pier" })).toBe("invalid_phone");
    expect(staffInputError({ phone: "0811112222", role: "admin" })).toBe("invalid_role");
    expect(staffInputError({ phone: "0811112222", role: "resort" })).toBe("invalid_resort_slug");
    expect(staffInputError({ phone: "0811112222", role: "resort", resortSlug: "sita" })).toBeNull();
  });
});

describe("approve form", () => {
  it("needs a slug and a phone (from the form or the lead)", () => {
    expect(approveInputError({ resortSlug: "Bad Slug", phone: "" }, "0811112222")).toBe("invalid_resort_slug");
    expect(approveInputError({ resortSlug: "sita", phone: "" })).toBe("phone_required");
    expect(approveInputError({ resortSlug: "sita", phone: "" }, "0811112222")).toBeNull();
    expect(approveInputError({ resortSlug: "sita", phone: "12" })).toBe("invalid_phone");
  });
});

describe("lead statuses", () => {
  it("offers sensible next steps", () => {
    expect(leadNextStatuses("new")).toEqual(["contacted", "approved", "rejected"]);
    expect(leadNextStatuses("approved")).toEqual([]);
    expect(leadNextStatuses("rejected")).toEqual(["contacted"]);
  });
  it("lists open applications first, newest first", () => {
    const leads = [
      { id: "a", status: "approved" as const, createdAt: "2026-12-03" },
      { id: "b", status: "new" as const, createdAt: "2026-12-01" },
      { id: "c", status: "contacted" as const, createdAt: "2026-12-02" },
      { id: "d", status: "new" as const, createdAt: "2026-12-02" },
    ];
    expect(sortLeads(leads).map((l) => l.id)).toEqual(["d", "b", "c", "a"]);
  });
});
