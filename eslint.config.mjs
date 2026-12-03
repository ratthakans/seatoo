// One lint config for the web products and the platform (S-2).
import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const WEBSITE = ["@/components/website/*", "@/components/booking/*", "@/components/account/*"];
const BACKOFFICE = ["@/components/backoffice/*"];
const msg = "Products don't import each other. Ask the PM to move shared code into components/shared.";
// S-8: catalog/engine carry costs and commissions. Guest-facing components use the public modules
// (@seatoo/domain/resorts, schedule, contact, clock, concierge) so none of that reaches the browser.
const INTERNAL = {
  group: ["@seatoo/domain/catalog", "@seatoo/domain/engine"],
  message: "Internal pricing data. Use @seatoo/domain/{resorts,schedule,contact,clock} in guest-facing components (S-8).",
};

export default [
  { ignores: ["**/node_modules/**", "**/.next/**", "**/build/**", "packages/design-tokens/src/index.ts", "apps/web/src/lib/api-types.ts"] },
  ...compat
    .extends("next/core-web-vitals", "next/typescript")
    .map((c) => ({ ...c, settings: { ...c.settings, next: { rootDir: "apps/web" } } })),
  {
    rules: {
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
  // Product boundaries (CLAUDE.md): website ↔ backoffice never import each other; shared imports no product.
  {
    files: ["apps/web/src/app/(website)/**", "apps/web/src/app/(account)/**", "apps/web/src/components/{website,booking,account}/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: BACKOFFICE, message: msg }] }] },
  },
  {
    files: ["apps/web/src/components/{website,booking,account}/**"],
    ignores: ["**/*.test.ts", "**/*.test.tsx"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: BACKOFFICE, message: msg }, INTERNAL] }] },
  },
  {
    files: ["apps/web/src/app/(backoffice)/**", "apps/web/src/components/backoffice/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: WEBSITE, message: msg }] }] },
  },
  {
    files: ["apps/web/src/components/shared/**", "apps/web/src/lib/**", "apps/web/src/app/api/**", "packages/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: [...WEBSITE, ...BACKOFFICE], message: msg }] }] },
  },
  {
    files: ["apps/web/src/components/shared/**"],
    ignores: ["**/*.test.ts", "**/*.test.tsx"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: [...WEBSITE, ...BACKOFFICE], message: msg }, INTERNAL] }] },
  },
  // Pure domain code: no Next, no server, no fs.
  {
    files: ["packages/domain/src/**", "packages/design-tokens/src/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["next", "next/*", "@seatoo/server/*", "fs", "node:fs"], message: "packages/domain must stay pure TS." }] },
      ],
    },
  },
  {
    // Public domain modules never depend on the internal catalog/engine (S-8).
    files: ["packages/domain/src/**"],
    ignores: ["packages/domain/src/catalog.ts", "packages/domain/src/engine.ts", "packages/domain/src/**/*.test.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { group: ["next", "next/*", "@seatoo/server/*", "fs", "node:fs"], message: "packages/domain must stay pure TS." },
            { group: ["./catalog", "./engine"], message: "Public domain modules must not import internal pricing data (S-8)." },
          ],
        },
      ],
    },
  },
];
