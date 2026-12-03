import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { colors } from "@seatoo/design-tokens";

/**
 * D-5 guard: website / account / booking code uses token classes (`text-brand-800`, `bg-linen`,
 * `border-stone-hairline`, `var(--st-*)`) — never a hex that duplicates a design token or the old logo navy.
 */
const SRC = fileURLToPath(new URL("../..", import.meta.url)); // apps/web/src
const ROOTS = ["app/(website)", "app/(account)", "components/website", "components/booking", "components/account"];
const FORBIDDEN = new Set([...Object.values(colors), "#0a2e5c", "#041d2c", "#0d425e", "#145779", "#d4492b"].map((h) => h.toLowerCase()));

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return files(p);
    return /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name) ? [p] : [];
  });
}

describe("website colours come from tokens", () => {
  it("has no hard-coded hex that duplicates a token", () => {
    const hits: string[] = [];
    for (const root of ROOTS) {
      for (const file of files(join(SRC, root))) {
        const text = readFileSync(file, "utf8");
        for (const m of text.matchAll(/#[0-9a-fA-F]{6}\b/g)) {
          if (FORBIDDEN.has(m[0].toLowerCase())) hits.push(`${relative(SRC, file)}: ${m[0]}`);
        }
      }
    }
    expect(hits).toEqual([]);
  });
});
