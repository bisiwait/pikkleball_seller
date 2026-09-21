/**
 * Post-deploy health check against a production (or preview) URL.
 *
 * Usage:
 *   PRODUCTION_URL=https://your-app.vercel.app npm run verify:production
 *   npm run verify:production -- --url https://your-app.vercel.app
 *   npm run verify:production -- --url https://... --slug six-zero-double-black-diamond-16mm
 *
 * Requires `.env.local` with SUPABASE_SERVICE_ROLE_KEY to verify outbound_clicks logging.
 */

import { config } from "dotenv";

config({ path: ".env.local" });

import { createAdminClient } from "./lib/supabase-admin";

const DEFAULT_SLUG = "six-zero-double-black-diamond-16mm";
const REDIRECT_WAIT_MS = 1500;

interface CheckResult {
  name: string;
  ok: boolean;
  detail: string;
}

function parseArgs(): { baseUrl: string; slug: string } {
  const args = process.argv.slice(2);
  let baseUrl =
    process.env.PRODUCTION_URL?.trim() ??
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ??
    "";
  let slug = DEFAULT_SLUG;

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--url" && args[i + 1]) {
      baseUrl = args[i + 1].replace(/\/$/, "");
      i += 1;
    } else if (args[i] === "--slug" && args[i + 1]) {
      slug = args[i + 1];
      i += 1;
    }
  }

  if (!baseUrl) {
    throw new Error(
      "Missing production URL. Set PRODUCTION_URL or pass --url https://your-app.vercel.app",
    );
  }

  return { baseUrl, slug };
}

async function fetchStatus(
  url: string,
  init?: RequestInit,
): Promise<{ status: number; contentType: string | null; location: string | null }> {
  const response = await fetch(url, {
    ...init,
    redirect: init?.redirect ?? "follow",
  });

  return {
    status: response.status,
    contentType: response.headers.get("content-type"),
    location: response.headers.get("location"),
  };
}

async function resolveTestPriceId(slug: string): Promise<string> {
  const supabase = createAdminClient();

  const { data: gear, error: gearError } = await supabase
    .from("gears")
    .select("id")
    .eq("slug", slug)
    .maybeSingle();

  if (gearError || !gear) {
    throw new Error(`Could not resolve gear for slug "${slug}": ${gearError?.message ?? "not found"}`);
  }

  const { data: price, error: priceError } = await supabase
    .from("gear_prices")
    .select("id")
    .eq("gear_id", gear.id)
    .eq("in_stock", true)
    .limit(1)
    .maybeSingle();

  if (priceError || !price) {
    throw new Error(
      `Could not resolve in-stock price for slug "${slug}": ${priceError?.message ?? "not found"}`,
    );
  }

  return price.id;
}

async function countOutboundClicks(priceId: string): Promise<number> {
  const supabase = createAdminClient();
  const { count, error } = await supabase
    .from("outbound_clicks")
    .select("*", { count: "exact", head: true })
    .eq("gear_price_id", priceId);

  if (error) {
    throw new Error(`Failed to count outbound_clicks: ${error.message}`);
  }

  return count ?? 0;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runChecks(baseUrl: string, slug: string): Promise<CheckResult[]> {
  const results: CheckResult[] = [];

  const catalogUrl = `${baseUrl}/pickleball`;
  const catalog = await fetchStatus(catalogUrl);
  results.push({
    name: "Catalog page",
    ok: catalog.status === 200,
    detail: `GET ${catalogUrl} → ${catalog.status}`,
  });

  if (catalog.status === 200) {
    const html = await fetch(catalogUrl).then((response) => response.text());
    const expectedGaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();
    const hasFirstPartyLoader = html.includes("/analytics/gtag/js");
    const hasInlineConfig =
      html.includes("send_page_view") &&
      html.includes("window.gtag = gtag") &&
      html.includes("transport_url");
    const hasExpectedId = expectedGaId ? html.includes(expectedGaId) : true;
    const gaOk = hasFirstPartyLoader && hasInlineConfig && hasExpectedId;
    results.push({
      name: "Google Analytics tag (SSR)",
      ok: gaOk,
      detail: expectedGaId
        ? `first-party loader=${hasFirstPartyLoader}, inline config=${hasInlineConfig}, id=${expectedGaId} present=${hasExpectedId}`
        : `first-party loader=${hasFirstPartyLoader}, inline config=${hasInlineConfig} (NEXT_PUBLIC_GA_MEASUREMENT_ID not set locally)`,
    });

    if (expectedGaId) {
      const proxyUrl = `${baseUrl}/analytics/g/collect?v=2&tid=${encodeURIComponent(expectedGaId)}&en=page_view&dl=${encodeURIComponent(catalogUrl)}`;
      const proxy = await fetchStatus(proxyUrl);
      const proxyOk = proxy.status === 204 || proxy.status === 200;
      results.push({
        name: "GA first-party proxy",
        ok: proxyOk,
        detail: `GET ${proxyUrl} → ${proxy.status}`,
      });
    }
  }

  const detailUrl = `${baseUrl}/pickleball/${slug}`;
  const detail = await fetchStatus(detailUrl);
  results.push({
    name: "Paddle detail page",
    ok: detail.status === 200,
    detail: `GET ${detailUrl} → ${detail.status}`,
  });

  const ogUrl = `${detailUrl}/opengraph-image`;
  const og = await fetchStatus(ogUrl);
  const ogOk =
    og.status === 200 && (og.contentType?.includes("image/png") ?? false);
  results.push({
    name: "Dynamic OGP image",
    ok: ogOk,
    detail: `GET ${ogUrl} → ${og.status}, content-type=${og.contentType ?? "none"}`,
  });

  let priceId: string;
  try {
    priceId = await resolveTestPriceId(slug);
  } catch (error) {
    results.push({
      name: "Redirect + outbound_clicks",
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
    });
    return results;
  }

  const redirectUrl = `${baseUrl}/api/redirect/${priceId}`;
  let beforeCount = 0;

  try {
    beforeCount = await countOutboundClicks(priceId);
  } catch (error) {
    results.push({
      name: "Redirect + outbound_clicks",
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
    });
    return results;
  }

  const redirect = await fetchStatus(redirectUrl, { redirect: "manual" });
  const redirectOk = redirect.status === 302 || redirect.status === 307;

  await sleep(REDIRECT_WAIT_MS);

  let afterCount = beforeCount;
  let clickLogged = false;

  try {
    afterCount = await countOutboundClicks(priceId);
    clickLogged = afterCount === beforeCount + 1;
  } catch (error) {
    results.push({
      name: "Redirect endpoint",
      ok: redirectOk,
      detail: `GET ${redirectUrl} → ${redirect.status}${redirect.location ? ` location=${redirect.location}` : ""}`,
    });
    results.push({
      name: "outbound_clicks insert",
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
    });
    return results;
  }

  results.push({
    name: "Redirect endpoint",
    ok: redirectOk,
    detail: `GET ${redirectUrl} → ${redirect.status}${redirect.location ? ` location=${redirect.location}` : ""}`,
  });
  results.push({
    name: "outbound_clicks insert",
    ok: clickLogged,
    detail: `count ${beforeCount} → ${afterCount} (expected +1)`,
  });

  return results;
}

async function main() {
  const { baseUrl, slug } = parseArgs();

  console.log(`=== Production verification ===`);
  console.log(`Target: ${baseUrl}`);
  console.log(`Slug:   ${slug}\n`);

  const results = await runChecks(baseUrl, slug);
  let failed = 0;

  for (const result of results) {
    const icon = result.ok ? "✓" : "✗";
    console.log(`${icon} ${result.name}: ${result.detail}`);
    if (!result.ok) failed += 1;
  }

  console.log("");
  if (failed === 0) {
    console.log("All checks passed.");
    process.exit(0);
  }

  console.error(`${failed} check(s) failed.`);
  process.exit(1);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
