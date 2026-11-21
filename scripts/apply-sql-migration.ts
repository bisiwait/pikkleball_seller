#!/usr/bin/env node
/**
 * Apply a SQL migration file via Postgres (not PostgREST).
 *
 * Usage:
 *   npm run db:apply-migration -- supabase/migrations/20261121000001_sync_audit.sql
 *
 * Requires one of:
 *   DATABASE_URL
 *   SUPABASE_DB_PASSWORD (+ NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL)
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import pg from "pg";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

function resolveDatabaseUrl(): string {
  const fromEnv = [
    process.env.DATABASE_URL,
    process.env.SUPABASE_DATABASE_URL,
    process.env.POSTGRES_URL,
  ]
    .map((v) => v?.trim())
    .find(Boolean);
  if (fromEnv) return fromEnv;

  const password = process.env.SUPABASE_DB_PASSWORD?.trim();
  if (!password) {
    throw new Error(
      "Set DATABASE_URL or SUPABASE_DB_PASSWORD (Supabase Dashboard → Project Settings → Database).",
    );
  }

  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim() ||
    "";
  const match = supabaseUrl.match(/https:\/\/([a-z0-9]+)\.supabase\.co/i);
  if (!match) {
    throw new Error("Could not parse project ref from Supabase URL.");
  }

  const ref = match[1];
  const host = process.env.SUPABASE_DB_HOST?.trim() || `db.${ref}.supabase.co`;
  const port = process.env.SUPABASE_DB_PORT?.trim() || "5432";
  const user = process.env.SUPABASE_DB_USER?.trim() || "postgres";

  return `postgresql://${encodeURIComponent(user)}:${encodeURIComponent(password)}@${host}:${port}/postgres`;
}

async function main() {
  const sqlPath = process.argv[2];
  if (!sqlPath) {
    console.error("Usage: tsx scripts/apply-sql-migration.ts <path/to/file.sql>");
    process.exit(1);
  }

  const abs = resolve(process.cwd(), sqlPath);
  const sql = readFileSync(abs, "utf8");
  const connectionString = resolveDatabaseUrl();

  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  });

  await client.connect();
  try {
    await client.query(sql);
    console.log(`Applied: ${sqlPath}`);
  } finally {
    await client.end();
  }
}

main().catch((error) => {
  console.error(
    "\nMigration apply failed:",
    error instanceof Error ? error.message : error,
  );
  process.exit(1);
});