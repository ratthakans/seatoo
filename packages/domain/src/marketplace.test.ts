import { describe, expect, it } from "vitest";
import { BOOKABLE_SLUGS, findCatalogItem, listCatalog, MARKETPLACE_CATALOG, perPersonPrice } from "./marketplace";
import { RESORTS } from "./resorts";

describe("SEATOO v10.1 Marketplace Catalog", () => {
  it("exposes all 3 commercial pillars for Koh Lipe (transfers, stays, activities)", () => {
    expect(listCatalog({ includeUnsigned: true, route: "lipe", kind: "transfer" }).length).toBeGreaterThanOrEqual(4);
    expect(listCatalog({ includeUnsigned: true, route: "lipe", kind: "stay" }).length).toBeGreaterThanOrEqual(4);
    expect(listCatalog({ includeUnsigned: true, route: "lipe", kind: "activity" }).length).toBeGreaterThanOrEqual(4);
  });

  it("Contextual White-Label: hides competitor stays when entering via /r/[resort]", () => {
    const whiteLabel = listCatalog({ includeUnsigned: true, route: "lipe", whiteLabelResort: "idyllic-concept" });
    expect(whiteLabel.some((i) => i.kind === "stay")).toBe(false);
    expect(whiteLabel.some((i) => i.kind === "activity")).toBe(true);
    expect(whiteLabel.some((i) => i.kind === "transfer")).toBe(true);
  });

  it("Pre-Payment Contact Masking: never leaks raw wa.me or phone numbers in public catalog copy", () => {
    const json = JSON.stringify(MARKETPLACE_CATALOG);
    expect(json).not.toMatch(/wa\.me\//i);
    expect(json).not.toMatch(/\b0[689]\d[- ]?\d{3}[- ]?\d{4}\b/);
  });

  it("Auto Per-Person Math: private charter becomes cheaper per person than join-in for 4 guests", () => {
    const snorkel = findCatalogItem("lipe-4-island-inner-snorkel")!;
    const joinIn = snorkel.options.find((o) => o.id === "join-in")!;
    const priv = snorkel.options.find((o) => o.id === "private-boat")!;

    const join4 = perPersonPrice(joinIn, 4);
    const priv4 = perPersonPrice(priv, 4);
    expect(join4.totalThb).toBe(3800);
    expect(join4.perPersonThb).toBe(950);
    expect(priv4.totalThb).toBe(2800);
    expect(priv4.perPersonThb).toBe(700);
    expect(priv4.perPersonThb).toBeLessThan(join4.perPersonThb);
    expect(priv4.boatsNeeded).toBe(1);

    // 5 guests require 2 private boats (maxPax 4)
    expect(perPersonPrice(priv, 5).boatsNeeded).toBe(2);
  });

  it("filters stays by beach and supports keyword search in TH and EN", () => {
    const sunrise = listCatalog({ includeUnsigned: true, route: "lipe", kind: "stay", beach: "sunrise" });
    expect(sunrise.length).toBeGreaterThan(0);
    expect(sunrise.every((s) => s.beachKey === "sunrise")).toBe(true);

    const scuba = listCatalog({ includeUnsigned: true, route: "lipe", q: "scuba" });
    expect(scuba.some((i) => i.slug === "lipe-scuba-discover-fun-dive")).toBe(true);

    const thaiQuery = listCatalog({ includeUnsigned: true, route: "lipe", q: "พระอาทิตย์ตก" });
    expect(thaiQuery.some((i) => i.slug === "lipe-sunset-longtail-charter")).toBe(true);
  });

  it("assigns a distinct cover photograph to every marketplace catalog item", () => {
    const images = MARKETPLACE_CATALOG.map((item) => item.image);
    expect(new Set(images).size).toBe(MARKETPLACE_CATALOG.length);
  });

  it("filters stays and activities accurately by island zone (e.g. pattaya, sunrise, sunset, walking-street)", () => {
    const pattayaStays = listCatalog({ includeUnsigned: true, route: "lipe", kind: "stay", zone: "pattaya" });
    expect(pattayaStays.length).toBe(3);
    expect(pattayaStays.every((s) => s.zoneId === "pattaya")).toBe(true);

    const sunsetActs = listCatalog({ includeUnsigned: true, route: "lipe", kind: "activity", zone: "sunset" });
    expect(sunsetActs.some((a) => a.slug === "lipe-sunset-longtail-charter")).toBe(true);

    const walkingStreetActs = listCatalog({ includeUnsigned: true, route: "lipe", kind: "activity", zone: "walking-street" });
    expect(walkingStreetActs.some((a) => a.slug === "lipe-scuba-discover-fun-dive")).toBe(true);
  });
});

describe("launch guards (GL-1, GL-2)", () => {
  it("never hard-codes a star rating or review count", () => {
    for (const item of MARKETPLACE_CATALOG) {
      expect(item.rating, item.slug).toBeUndefined();
      expect(item.reviews, item.slug).toBeUndefined();
    }
    for (const r of RESORTS) expect("rating" in r || "reviews" in r, r.slug).toBe(false);
  });

  it("only the signed core transfer is bookable", () => {
    expect([...BOOKABLE_SLUGS]).toEqual(["hdy-lipe-roundtrip"]);
    expect(MARKETPLACE_CATALOG.filter((i) => i.bookable).map((i) => i.slug)).toEqual(["hdy-lipe-roundtrip"]);
  });

  it("items guests can't book never promise an instant confirmation", () => {
    for (const item of MARKETPLACE_CATALOG.filter((i) => !i.bookable)) {
      expect(
        item.badges.some((b) => /instant confirm/i.test(b.en)),
        item.slug,
      ).toBe(false);
      expect(
        item.options.some((o) => o.tag && /instant confirm/i.test(o.tag.en)),
        item.slug,
      ).toBe(false);
    }
  });
});

describe("R-24 guest view: no unsigned partner names or prices", async () => {
  const { listCatalog, findGuestCatalogItem, BOOKABLE_SLUGS } = await import("./marketplace");
  it("hides unsigned stays and shows no price on anything guests can't book", () => {
    const guest = listCatalog({ route: "lipe" });
    expect(guest.some((i) => i.kind === "stay" && !i.bookable)).toBe(false);
    for (const i of guest.filter((x) => !x.bookable)) {
      expect(i.priceOnRequest).toBe(true);
      expect(i.priceFrom).toBe(0);
      expect(i.options.every((o) => o.priceThb === 0)).toBe(true);
      expect(i.confirmation).toBe("request");
    }
    for (const slug of BOOKABLE_SLUGS) expect(findGuestCatalogItem(slug)?.priceFrom).toBeGreaterThan(0);
    expect(findGuestCatalogItem("stay-idyllic-concept")).toBeUndefined();
    const text = JSON.stringify(
      guest.filter((x) => !x.bookable).map((i) => [i.subtitle, i.badges, i.highlights, i.options.map((o) => [o.description, o.tag])]),
    );
    expect(text).not.toMatch(/\d:\d|Confirm in|ยืนยันใน/);
  });
});
