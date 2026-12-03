// S-8: after `next build`, make sure no guest-facing page ships SEATOO's internal numbers to the browser.
// Checks every JS chunk loaded by a (website) or (account) page (layouts included) for internal field names.
// Backoffice pages are staff-only and are not checked here.
import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const NEXT = "apps/web/.next";
const FORBIDDEN = ["costPerNight", "commissionRate", "cogsPerPax", "delayContingencyPerPax", "costPerDay", "bankAccount", "WELCOME200"];

const manifestPath = join(NEXT, "app-build-manifest.json");
if (!existsSync(manifestPath)) {
  console.error(`check-client-bundle: ${manifestPath} not found — run next build first`);
  process.exit(1);
}
const { pages } = JSON.parse(readFileSync(manifestPath, "utf8"));
const guestPages = Object.keys(pages).filter((p) => /^\/\((website|account)\)\//.test(p) && p.endsWith("/page"));
if (guestPages.length === 0) {
  console.error("check-client-bundle: no (website)/(account) pages in the build manifest");
  process.exit(1);
}

const files = new Set([...(pages["/layout"] ?? []), ...guestPages.flatMap((p) => pages[p])].filter((f) => f.endsWith(".js")));
const leaks = [];
for (const file of files) {
  const src = readFileSync(join(NEXT, file), "utf8");
  for (const word of FORBIDDEN) if (src.includes(word)) leaks.push(`${file}: ${word}`);
}

if (leaks.length) {
  console.error("Internal pricing data reaches the browser on guest pages (S-8):\n  " + leaks.join("\n  "));
  console.error("Import @seatoo/domain/{resorts,schedule,contact,clock} instead of catalog/engine in client components.");
  process.exit(1);
}
console.log(`check-client-bundle: ${guestPages.length} guest pages, ${files.size} chunks, no internal fields`);
