import { NextResponse } from "next/server";
import { sourcePathFromReferer } from "@/lib/analytics/click-event-fields";
import { scheduleClickEventLog } from "@/lib/analytics/log-click-event";
import { buildAffiliateProductUrl, isValidOutboundHttpUrl } from "@/lib/affiliate";
import { getGearBySlug } from "@/lib/data/gears";
import { buildAmazonJpSearchUrl } from "@/lib/market/amazon-jp";
import { buildJpGearMarketplaceSearchKeyword } from "@/lib/market/jp-gear-search-keyword";
import {
  AMAZON_JP_AFFILIATE_PARAM_TEMPLATE,
  isJpAmazonSearchAffiliateConfigured,
} from "@/lib/market/jp-marketplace-search-config";
import { buildRakutenIchibaSearchUrl } from "@/lib/market/rakuten-ichiba-search";

const VALID_MARKETPLACES = new Set(["rakuten", "amazon"]);

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug")?.trim();
  const marketplace = searchParams.get("marketplace")?.trim().toLowerCase();

  if (!slug || !marketplace || !VALID_MARKETPLACES.has(marketplace)) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  if (marketplace === "amazon" && !isJpAmazonSearchAffiliateConfigured()) {
    return NextResponse.json(
      { error: "Amazon affiliate tag not configured" },
      { status: 503 },
    );
  }

  const gear = await getGearBySlug(slug);
  if (!gear) {
    return NextResponse.json({ error: "Gear not found" }, { status: 404 });
  }

  const keyword = buildJpGearMarketplaceSearchKeyword(gear.brand, gear.model);
  const rawUrl =
    marketplace === "rakuten"
      ? buildRakutenIchibaSearchUrl(keyword)
      : buildAmazonJpSearchUrl(keyword);

  const destination = buildAffiliateProductUrl(
    rawUrl,
    marketplace === "rakuten" ? "楽天市場" : "Amazon.co.jp",
    marketplace === "amazon" ? AMAZON_JP_AFFILIATE_PARAM_TEMPLATE : null,
    marketplace === "rakuten"
      ? "https://www.rakuten.co.jp"
      : "https://www.amazon.co.jp",
  );

  if (!isValidOutboundHttpUrl(destination)) {
    return NextResponse.json({ error: "Invalid destination" }, { status: 502 });
  }

  scheduleClickEventLog({
    kind: "jp_search",
    gear_slug: gear.slug,
    marketplace,
    source_path: sourcePathFromReferer(request.headers.get("referer")),
  });

  return NextResponse.redirect(destination, 302);
}