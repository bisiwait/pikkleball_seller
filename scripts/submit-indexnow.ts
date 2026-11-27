#!/usr/bin/env node
/**
 * Submit IndexNow from production sitemap (full or delta).
 *
 * Usage:
 *   npm run indexnow:submit
 *   npm run indexnow:submit -- --full
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { runIndexNowAfterBatch } from "./lib/indexnow-after-sync";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const full = process.argv.includes("--full");

runIndexNowAfterBatch({ full }).catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});