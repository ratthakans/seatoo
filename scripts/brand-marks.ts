/** D-5: writes the logo SVG files from apps/web/src/components/shared/brand-mark.ts. Run: npm run brand */
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { MARK_FILES, markSvg } from "../apps/web/src/components/shared/brand-mark.ts";

const web = join(import.meta.dirname, "../apps/web");
for (const [file, surface] of Object.entries(MARK_FILES)) writeFileSync(join(web, "public/brand", file), markSvg(surface) + "\n");
// The browser tab icon is the dark mark too.
writeFileSync(join(web, "src/app/icon.svg"), markSvg("dark", "icon") + "\n");
console.log(`brand marks written: ${Object.keys(MARK_FILES).join(", ")}, src/app/icon.svg`);
