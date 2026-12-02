// One lint config for the web products and the platform (S-2).
import { FlatCompat } from "@eslint/eslintrc";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

const compat = new FlatCompat({ baseDirectory: dirname(fileURLToPath(import.meta.url)) });

const WEBSITE = ["@/components/website/*", "@/components/booking/*", "@/components/account/*"];
const BACKOFFICE = ["@/components/backoffice/*"];
const msg = "Products don't import each other. Ask the PM to move shared code into components/shared.";

export default [
  { ignores: ["**/node_modules/**", "**/.next/**", "**/build/**", "packages/design-tokens/src/index.ts", "apps/web/src/lib/api-types.ts"] },
  ...compat.extends("next/core-web-vitals", "next/typescript").map((c) => ({ ...c, settings: { ...c.settings, next: { rootDir: "apps/web" } } })),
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
    files: ["apps/web/src/app/(backoffice)/**", "apps/web/src/components/backoffice/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: WEBSITE, message: msg }] }] },
  },
  {
    files: ["apps/web/src/components/shared/**", "apps/web/src/lib/**", "apps/web/src/app/api/**", "packages/**"],
    rules: { "no-restricted-imports": ["error", { patterns: [{ group: [...WEBSITE, ...BACKOFFICE], message: msg }] }] },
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
];
