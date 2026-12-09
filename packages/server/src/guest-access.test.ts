import { describe, expect, it } from "vitest";
import type { ConciergeBooking } from "@seatoo/domain/concierge";
import { vi } from "vitest";
import {
  guestBookingLink,
  guestKey,
  guestSecret,
  maskEmail,
  maskPhone,
  ownsBooking,
  phoneProofMatches,
  shortName,
  validGuestKey,
} from "./guest-access";
import { code } from "./db";

const b = { code: "ST-ABCDEFGH23", userId: "u-1", contact: { name: "Nattapol Thalengam", phone: "081-234-5678" } } as ConciergeBooking;

describe("guest access (R-18)", () => {
  it("booking codes are long and from the safe alphabet", () => {
    const c = code("ST-", 10);
    expect(c).toMatch(/^ST-[A-HJ-NP-Z2-9]{10}$/);
    expect(new Set(Array.from({ length: 200 }, () => code("ST-", 10))).size).toBe(200);
  });
  it("only the owner, the key holder or someone who knows the phone gets in", () => {
    expect(ownsBooking(b, {})).toBe(false);
    expect(ownsBooking(b, { userId: "u-2" })).toBe(false);
    expect(ownsBooking(b, { userId: "u-1" })).toBe(true);
    expect(ownsBooking(b, { userPhone: "+66812345678" })).toBe(true);
    expect(ownsBooking(b, { phone: "0812345678" })).toBe(true);
    expect(ownsBooking(b, { phone: "0899999999" })).toBe(false);
    expect(ownsBooking(b, { key: guestKey(b.code) })).toBe(true);
    expect(ownsBooking(b, { key: guestKey("ST-OTHER") })).toBe(false);
    expect(validGuestKey(b.code, "x")).toBe(false);
  });
  it("key is case-insensitive on the code and goes into the guest link", () => {
    expect(guestKey("st-abcdefgh23")).toBe(guestKey(b.code));
    expect(guestBookingLink("https://seatoo.co/", b.code)).toBe(`https://seatoo.co/booking/ST-ABCDEFGH23?k=${guestKey(b.code)}`);
  });
  it("masks", () => {
    expect(maskPhone("+66 81 234 5678")).toBe("•••• 78");
    expect(maskEmail("nattapol@example.com")).toBe("n•••@example.com");
    expect(shortName("Nattapol Thalengam")).toBe("Nattapol T.");
    expect(shortName("Anna")).toBe("Anna");
  });

  it("A2: a foreign number typed in local form still proves the booking", () => {
    expect(phoneProofMatches("07700 900123", "+44 7700 900123")).toBe(true);
    expect(phoneProofMatches("0812345678", "+66 81 234 5678")).toBe(true);
    expect(phoneProofMatches("07700 900124", "+44 7700 900123")).toBe(false);
    expect(phoneProofMatches("123", "+44 7700 900123")).toBe(false);
  });

  it("A2: every Vercel environment needs its own guest key secret", () => {
    vi.stubEnv("SEATOO_GUEST_KEY_SECRET", "");
    vi.stubEnv("CRON_SECRET", "cron");
    vi.stubEnv("VERCEL_ENV", "preview");
    expect(() => guestSecret()).toThrow("guest_key_secret_missing");
    vi.stubEnv("SEATOO_GUEST_KEY_SECRET", "s3cret");
    expect(guestSecret()).toBe("s3cret");
    vi.unstubAllEnvs();
  });
});
