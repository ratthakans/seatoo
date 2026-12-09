import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { RouteLegs } from "./home-sections";

vi.mock("@/components/shared/providers", () => ({
  useCurrency: () => ({ money: (n: number) => `฿${n}` }),
}));

const { MarketplaceExplorer } = await import("./marketplace-explorer");

const th = (a: string) => a;
const en = (_: string, b: string) => b;

/** Unbacked claims (R-9): automation that isn't live, VIP/Fast-Track, points, superlatives. */
const CLAIMS =
  /VIP|Fast-Track|skip the line|Best seller|ยอดนิยม|vetted|Vetted|Maldives|verified driver|Arrival Sync|flight tracking|อัตโนมัติ|automatically|\+\d+ pts|cold towel|ผ้าเย็น/;

const PUBLIC_IMAGES = join(__dirname, "../../../public/images");

/** Files in /public/images that are byte-identical to another file there (borrowed photos, R-10). */
function borrowedImages(): Set<string> {
  const byHash = new Map<string, string[]>();
  for (const f of readdirSync(PUBLIC_IMAGES)) {
    const h = createHash("md5")
      .update(readFileSync(join(PUBLIC_IMAGES, f)))
      .digest("hex");
    byHash.set(h, [...(byHash.get(h) ?? []), `/images/${f}`]);
  }
  return new Set([...byHash.values()].filter((g) => g.length > 1).flat());
}

describe("home route legs (R-9 / R-10)", () => {
  it.each([
    ["th", th],
    ["en", en],
  ])("make no unbacked automation or VIP claims (%s)", (_lang, t) => {
    const html = renderToStaticMarkup(<RouteLegs t={t} />);
    expect(html).not.toMatch(CLAIMS);
  });

  it("says the SEATOO team messages the guest on WhatsApp", () => {
    expect(renderToStaticMarkup(<RouteLegs t={th} />)).toContain("ทีม SEATOO");
    expect(renderToStaticMarkup(<RouteLegs t={en} />)).toContain("SEATOO team");
  });

  it("uses no photo that is a byte-identical copy of another place's photo", () => {
    const html = renderToStaticMarkup(<RouteLegs t={en} />);
    for (const img of borrowedImages()) expect(html).not.toContain(img);
  });
});

describe("marketplace stays (R-10 / R-24)", () => {
  it("unsigned stays are hidden: no /r/<resort> link, no stay card, no room price", () => {
    for (const lang of ["th", "en"] as const) {
      const html = renderToStaticMarkup(<MarketplaceExplorer lang={lang} initialKind="stay" />);
      expect(html).not.toContain("data-stay-card");
      expect(html).not.toContain('href="/r/');
      expect(html).not.toMatch(/ห้องพักราคาอ้างอิง|Room reference price/);
    }
  });

  it("headers make no vetted / weather-promise claims", () => {
    const html = renderToStaticMarkup(<MarketplaceExplorer lang="en" initialKind="activity" />);
    expect(html).not.toMatch(/Vetted local captains|Weather Promise/);
  });
});
