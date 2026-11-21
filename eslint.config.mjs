import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const priceSyncRuntimeBoundary = {
  files: [
    "src/app/**/*.{ts,tsx}",
    "src/components/**/*.{ts,tsx}",
    "src/lib/**/*.{ts,tsx}",
  ],
  ignores: ["src/lib/matching/**"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        paths: [
          {
            name: "@/lib/matching/matcher",
            message:
              "Batch-only. Read gear_prices via src/lib/data/gears.ts. See docs/PRICE_SYNC_ARCHITECTURE.md",
          },
        ],
        patterns: [
          {
            group: [
              "**/scripts/lib/jp-price-sync*",
              "**/scripts/lib/intl-price-sync*",
              "**/scripts/lib/retailer-scrapers*",
              "**/scripts/lib/retailer-pipeline*",
            ],
            message:
              "External retailer sync belongs in scripts/ batch jobs only.",
          },
        ],
      },
    ],
  },
};

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  priceSyncRuntimeBoundary,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
