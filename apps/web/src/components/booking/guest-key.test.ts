import { describe, expect, it } from "vitest";
import { forgetGuestKey, GUEST_KEYS_STORAGE, plausibleKey, readGuestKey, saveGuestKey, splitKeyFromUrl } from "./guest-key";

function memory() {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
}

const KEY = "AbCdEfGhIjKlMnOpQrSt_-";

describe("guest key storage (R-18)", () => {
  it("keeps only code → key, matched case-insensitively", () => {
    const s = memory();
    saveGuestKey("st-ab12cd34ef", KEY, s);
    expect(readGuestKey("ST-AB12CD34EF", s)).toBe(KEY);
    expect(JSON.parse(s.data.get(GUEST_KEYS_STORAGE)!)).toEqual({ "ST-AB12CD34EF": KEY });
  });

  it("ignores missing or odd keys and broken storage", () => {
    const s = memory();
    saveGuestKey("ST-1", undefined, s);
    saveGuestKey("ST-1", "<script>", s);
    expect(readGuestKey("ST-1", s)).toBeUndefined();
    s.data.set(GUEST_KEYS_STORAGE, "{not json");
    expect(readGuestKey("ST-1", s)).toBeUndefined();
    expect(readGuestKey("ST-1", null)).toBeUndefined();
  });

  it("forgets a key and caps how many it keeps", () => {
    const s = memory();
    for (let i = 0; i < 25; i++) saveGuestKey(`ST-${i}`, KEY, s);
    expect(Object.keys(JSON.parse(s.data.get(GUEST_KEYS_STORAGE)!))).toHaveLength(20);
    expect(readGuestKey("ST-24", s)).toBe(KEY); // newest kept
    expect(readGuestKey("ST-0", s)).toBeUndefined(); // oldest dropped
    forgetGuestKey("ST-24", s);
    expect(readGuestKey("ST-24", s)).toBeUndefined();
  });

  it("plausibleKey accepts URL-safe ids only", () => {
    expect(plausibleKey(KEY)).toBe(true);
    expect(plausibleKey("short")).toBe(false);
    expect(plausibleKey("has space in it ok")).toBe(false);
    expect(plausibleKey(42)).toBe(false);
  });
});

describe("splitKeyFromUrl (R-18: ?k= leaves the address bar)", () => {
  it("takes k and keeps the rest of the URL", () => {
    expect(splitKeyFromUrl(`https://seatoo.co/booking/ST-1?k=${KEY}&utm=wa#pay`)).toEqual({
      key: KEY,
      cleanUrl: "/booking/ST-1?utm=wa#pay",
    });
    expect(splitKeyFromUrl(`https://seatoo.co/booking/ST-1?k=${KEY}`)).toEqual({ key: KEY, cleanUrl: "/booking/ST-1" });
  });

  it("drops a junk k from the URL without keeping it", () => {
    expect(splitKeyFromUrl("https://seatoo.co/booking/ST-1?k=%3Cx%3E")).toEqual({ key: undefined, cleanUrl: "/booking/ST-1" });
  });

  it("leaves URLs without k alone", () => {
    expect(splitKeyFromUrl("https://seatoo.co/booking/ST-1?x=1")).toEqual({ key: undefined, cleanUrl: null });
    expect(splitKeyFromUrl("not a url")).toEqual({ key: undefined, cleanUrl: null });
  });
});
