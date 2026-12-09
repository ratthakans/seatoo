import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { colors, label, toneOf } from "@seatoo/design-tokens";
import { ROUTES } from "@seatoo/domain/routes";
import { ISLAND_PHOTOS, PHOTO_ISLAND, groupRoutes, hasWaitlist, islandStatusLabel, islandStatusTone } from "./island-status";

vi.mock("@/components/shared/providers", () => ({
  useCurrency: () => ({ money: (n: number) => `฿${n}` }),
}));

const { MarketplaceExplorer } = await import("./marketplace-explorer");

describe("island status (L-4)", () => {
  it("only soon routes take waitlist sign-ups", () => {
    expect(hasWaitlist("soon")).toBe(true);
    expect(hasWaitlist("info")).toBe(false);
    expect(hasWaitlist("live")).toBe(false);
  });

  it("puts info islands in their own group, never under coming soon", () => {
    const g = groupRoutes(ROUTES);
    expect(g.info.map((r) => r.id)).toContain("chang");
    expect(g.soon.map((r) => r.id)).not.toContain("chang");
    expect(g.live.length + g.soon.length + g.info.length).toBe(ROUTES.length);
  });

  it("takes words and colours from design tokens", () => {
    for (const status of ["live", "soon", "info"] as const) {
      expect(islandStatusLabel(status, "th")).toBe(label(`route.${status}`, "th"));
      expect(islandStatusLabel(status, "en")).toBe(label(`route.${status}`, "en"));
      expect(islandStatusTone(status)).toBe(toneOf("route", status));
    }
    expect(islandStatusLabel("info", "en")).toBe("Travel info");
    expect(islandStatusTone("live")).toBe(colors.ok);
    expect(islandStatusTone("soon")).toBe(colors.warn);
    expect(islandStatusTone("info")).toBe(colors.muted);
  });

  it("no island shows a photo of another island", () => {
    for (const route of ROUTES) {
      const photo = ISLAND_PHOTOS[route.id];
      if (photo === null) continue;
      expect(PHOTO_ISLAND[photo], `${route.id} → ${photo}`).toBe(route.id);
    }
    expect(ISLAND_PHOTOS.chang).toBeNull();
    expect(ISLAND_PHOTOS.mak).toBeNull();
    expect(ISLAND_PHOTOS.phangan).toBeNull();
    expect(ISLAND_PHOTOS.yaonoi).toBeNull();
  });
});

describe("MarketplaceExplorer non-bookable islands", () => {
  it("Koh Chang (info): travel info, no waitlist, no launch wording, no other island's photo", () => {
    for (const lang of ["th", "en"] as const) {
      const html = renderToStaticMarkup(<MarketplaceExplorer lang={lang} initialRoute="chang" />);
      expect(html).toContain('data-status="info"');
      expect(html).toContain(label("route.info", lang));
      expect(html).toContain(lang === "en" ? "Koh Chang" : "เกาะช้าง");
      expect(html).not.toContain('data-testid="island-waitlist"');
      expect(html).not.toMatch(/Coming soon|เร็วๆ นี้|Notify me|แจ้งเตือนฉัน/);
      expect(html).not.toContain("/images/dest-koh-kood.jpg");
      expect(html).not.toMatch(/฿\d/);
    }
  });

  it("Koh Tao (soon): soon badge and the waitlist form", () => {
    const html = renderToStaticMarkup(<MarketplaceExplorer lang="en" initialRoute="tao" />);
    expect(html).toContain('data-status="soon"');
    expect(html).toContain("Coming soon");
    expect(html).toContain(label("route.soon", "en"));
    expect(html).toContain('data-testid="island-waitlist"');
  });
});

describe("borrowed photos (R-10)", async () => {
  const { createHash } = await import("node:crypto");
  const { readdirSync, readFileSync } = await import("node:fs");
  const { join } = await import("node:path");
  const { BORROWED_STAY_PHOTOS, catalogPhoto, lipePhoto, stayPhoto } = await import("./island-status");
  const dir = join(__dirname, "../../../public/images");
  const groups = new Map<string, string[]>();
  for (const f of readdirSync(dir)) {
    const h = createHash("md5")
      .update(readFileSync(join(dir, f)))
      .digest("hex");
    groups.set(h, [...(groups.get(h) ?? []), `/images/${f}`]);
  }
  const copies = [...groups.values()].filter((g) => g.length > 1);

  it("every stay photo that is a byte-identical copy of another file is marked borrowed", () => {
    for (const group of copies) {
      for (const src of group.filter((s) => s.startsWith("/images/stay-"))) expect(BORROWED_STAY_PHOTOS.has(src), src).toBe(true);
    }
  });

  it("stay cards show no borrowed photo; Koh Lipe content never shows another island", () => {
    for (const src of BORROWED_STAY_PHOTOS) expect(stayPhoto(src)).toBeNull();
    expect(lipePhoto("/images/dest-koh-kood.jpg")).toBe("/images/hero-lipe.jpg");
    expect(lipePhoto("/images/stay-akira.jpg")).toBe("/images/hero-lipe.jpg");
    expect(lipePhoto("/images/dest-koh-lipe.jpg")).toBe("/images/dest-koh-lipe.jpg");
    expect(catalogPhoto({ routeId: "lipe", kind: "stay" }, "/images/stay-akira.jpg")).toBeNull();
    expect(catalogPhoto({ routeId: "lipe", kind: "activity" }, "/images/dest-koh-kood.jpg")).toBe("/images/hero-lipe.jpg");
    expect(catalogPhoto({ routeId: "kood", kind: "activity" }, "/images/dest-koh-kood.jpg")).toBe("/images/dest-koh-kood.jpg");
  });
});
