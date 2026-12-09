import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/** R-24: the /r/ link no longer credits a resort, so no page promises resorts a commission on "your link". */
const SRC = fileURLToPath(new URL("../..", import.meta.url)); // apps/web/src
const PAGES = ["app/(website)/page.tsx", "app/(website)/for-resorts/page.tsx"];

describe("resort partner copy (R-24)", () => {
  it.each(PAGES)("%s makes no commission promise", (page) => {
    const text = readFileSync(`${SRC}/${page}`, "utf8");
    expect(text).not.toMatch(/commission|คอมมิชชั่น|commissionPct/i);
    expect(text).not.toMatch(/seatoo\.co\/r\//);
  });

  it("invites resorts to talk to us about partnering on /for-resorts", () => {
    const page = readFileSync(`${SRC}/app/(website)/for-resorts/page.tsx`, "utf8");
    expect(page).toContain("Talk to us about partnering");
  });

  it("W-3: home has no resort section — the footer links to /for-resorts", () => {
    const home = readFileSync(`${SRC}/app/(website)/page.tsx`, "utf8");
    expect(home).not.toMatch(/for-resorts|register\/partner/);
    const shell = readFileSync(`${SRC}/components/shared/shell.tsx`, "utf8");
    expect(shell).toContain('href="/for-resorts"');
  });
});
