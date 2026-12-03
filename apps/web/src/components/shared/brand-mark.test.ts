import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { MARK_FILES, markSvg } from "./brand-mark";

const dir = join(__dirname, "../../../public/brand");

describe("brand mark files (D-5)", () => {
  it.each(Object.entries(MARK_FILES))("public/brand/%s matches brand-mark.ts", (file, surface) => {
    // Regenerate with `npm run brand`.
    expect(readFileSync(join(dir, file), "utf8")).toBe(markSvg(surface) + "\n");
  });

  it("the browser tab icon is the dark mark", () => {
    expect(readFileSync(join(__dirname, "../../app/icon.svg"), "utf8")).toBe(markSvg("dark", "icon") + "\n");
  });
});
