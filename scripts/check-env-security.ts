/**
 * Static security check: ensure server-only secrets are not bundled for the browser.
 *
 * Usage:
 *   npm run check:security
 *   npm run check:security -- --require-build
 */

import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

const ROOT = join(import.meta.dirname, "..");
const SRC = join(ROOT, "src");
const STATIC_DIR = join(ROOT, ".next", "static");

const SERVER_ONLY_PATTERNS = [
  "SUPABASE_SERVICE_ROLE_KEY",
  "createAdminClient",
  "from \"@/lib/supabase/admin\"",
  "from '@/lib/supabase/admin'",
];

const CLIENT_SECRET_PATTERNS = [
  /sb_secret_[A-Za-z0-9_-]+/,
  /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/,
];

function collectFiles(dir: string, ext: RegExp, acc: string[] = []): string[] {
  if (!existsSync(dir)) return acc;

  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      collectFiles(fullPath, ext, acc);
    } else if (ext.test(entry.name)) {
      acc.push(fullPath);
    }
  }

  return acc;
}

function isClientComponent(filePath: string, content: string): boolean {
  return (
    filePath.endsWith(".tsx") &&
    /^["']use client["'];?\s*$/m.test(content.split("\n")[0] ?? "")
  );
}

function checkSourceImports(): string[] {
  const issues: string[] = [];
  const files = collectFiles(SRC, /\.(tsx?|jsx?)$/);

  for (const filePath of files) {
    const content = readFileSync(filePath, "utf8");
    const rel = relative(ROOT, filePath);

    if (!isClientComponent(filePath, content)) continue;

    for (const pattern of SERVER_ONLY_PATTERNS) {
      if (content.includes(pattern)) {
        issues.push(
          `Client Component imports server-only code: ${rel} contains "${pattern}"`,
        );
      }
    }
  }

  const publicEnvInNonPublicFiles = collectFiles(SRC, /\.(tsx?|jsx?)$/)
    .filter((filePath) => !filePath.includes(`${join("src", "lib", "supabase")}`))
    .filter((filePath) => {
      const content = readFileSync(filePath, "utf8");
      return (
        content.includes("SUPABASE_SERVICE_ROLE_KEY") &&
        !content.includes("NEXT_PUBLIC_")
      );
    });

  for (const filePath of publicEnvInNonPublicFiles) {
    if (filePath.endsWith("admin.ts")) continue;
    issues.push(
      `Non-admin file references SUPABASE_SERVICE_ROLE_KEY: ${relative(ROOT, filePath)}`,
    );
  }

  return issues;
}

function checkClientBundle(requireBuild: boolean): string[] {
  if (!existsSync(STATIC_DIR)) {
    if (requireBuild) {
      return [
        "`.next/static` not found. Run `npm run build` before `npm run check:security -- --require-build`.",
      ];
    }
    return [
      "Skipped client bundle scan (`.next/static` missing). Run with `--require-build` after build.",
    ];
  }

  const issues: string[] = [];
  const chunks = collectFiles(STATIC_DIR, /\.(js|js\.map)$/);

  for (const filePath of chunks) {
    const content = readFileSync(filePath, "utf8");

    for (const pattern of ["SUPABASE_SERVICE_ROLE_KEY", "createAdminClient"]) {
      if (content.includes(pattern)) {
        issues.push(
          `Client bundle leak: ${relative(ROOT, filePath)} contains "${pattern}"`,
        );
      }
    }

    for (const pattern of CLIENT_SECRET_PATTERNS) {
      if (pattern.test(content)) {
        issues.push(
          `Client bundle may contain a secret key: ${relative(ROOT, filePath)}`,
        );
      }
    }
  }

  return issues;
}

function main() {
  const requireBuild = process.argv.includes("--require-build");
  const sourceIssues = checkSourceImports();
  const bundleIssues = checkClientBundle(requireBuild);
  const warnings = bundleIssues.filter((msg) => msg.startsWith("Skipped"));
  const errors = [...sourceIssues, ...bundleIssues.filter((msg) => !msg.startsWith("Skipped"))];

  console.log("=== Environment & bundle security check ===\n");

  if (warnings.length > 0) {
    for (const warning of warnings) {
      console.log(`⚠ ${warning}`);
    }
    console.log("");
  }

  if (errors.length === 0) {
    console.log("✓ No server-only secret exposure detected.");
    process.exit(0);
  }

  for (const error of errors) {
    console.error(`✗ ${error}`);
  }

  process.exit(1);
}

main();
