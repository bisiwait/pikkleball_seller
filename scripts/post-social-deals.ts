/**
 * Post the next deal to X (or preview with --dry-run).
 *
 * Usage:
 *   npm run post:social -- --market jp
 *   npm run post:social -- --market intl --dry-run
 *
 * Requires X API credentials for live posts:
 *   X_API_KEY, X_API_SECRET, X_ACCESS_TOKEN, X_ACCESS_TOKEN_SECRET
 */

import { config } from "dotenv";

config({ path: ".env.local" });

import {
  parseAutoPostMarket,
  runAutoSocialPost,
} from "../src/lib/share/auto-post";

function parseArgs(): { market: "jp" | "intl"; dryRun: boolean } {
  const args = process.argv.slice(2);
  let market: "jp" | "intl" = "jp";
  let dryRun = false;

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--market" && args[i + 1]) {
      market = parseAutoPostMarket(args[i + 1]);
      i += 1;
    } else if (args[i] === "--dry-run") {
      dryRun = true;
    }
  }

  return { market, dryRun };
}

async function main() {
  const { market, dryRun } = parseArgs();
  console.log(`=== Social auto-post (${market}${dryRun ? ", dry-run" : ""}) ===\n`);

  const result = await runAutoSocialPost({ market, dryRun });

  console.log(JSON.stringify(result, null, 2));

  if (!result.ok) {
    process.exit(1);
  }

  if (result.reason === "x_not_configured") {
    console.log(
      "\nX API keys not set — preview only. Add credentials to Vercel or .env.local.",
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
