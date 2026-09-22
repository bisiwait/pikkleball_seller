import { getMarketPublicUrl } from "@/lib/market/config";
import { pickDealsForMarket } from "@/lib/share/deal-picks";
import { buildAutoPostContent } from "@/lib/share/social-templates";
import { getPickleballCatalogForMarket } from "@/lib/data/gears";
import { getSiteMarket } from "@/lib/market/server";

export const runtime = "nodejs";
export const revalidate = 3600;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function formatRssDate(date: Date): string {
  return date.toUTCString();
}

export async function GET() {
  const market = await getSiteMarket();
  const gears = await getPickleballCatalogForMarket(market);
  const { picks: deals } = pickDealsForMarket(gears, market, 20);
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const feedUrl = `${origin}/feed/deals.xml`;
  const now = formatRssDate(new Date());

  const items = deals
    .map((deal) => {
      const content = buildAutoPostContent({
        brand: deal.gear.brand,
        model: deal.gear.model,
        effectivePrice: deal.offer.effectivePrice,
        currency: deal.offer.currency,
        couponCode: deal.offer.couponCode,
        discountPercent: deal.discountPercent,
        pageUrl: deal.pageUrl.replace("utm_medium=auto", "utm_medium=rss"),
        market,
      });

      return `
    <item>
      <title>${escapeXml(content.headline)}</title>
      <link>${escapeXml(content.url)}</link>
      <guid isPermaLink="true">${escapeXml(content.url)}</guid>
      <pubDate>${now}</pubDate>
      <description>${escapeXml(content.body)}</description>
    </item>`;
    })
    .join("");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>${escapeXml(market === "jp" ? "GearCompare セール速報" : "GearCompare Paddle Deals")}</title>
    <link>${escapeXml(`${origin}/pickleball/deals`)}</link>
    <description>${escapeXml(market === "jp" ? "クーポン・割引パドルの自動更新フィード" : "Auto-updated coupon and discount paddle deals")}</description>
    <language>${market === "jp" ? "ja" : "en"}</language>
    <lastBuildDate>${now}</lastBuildDate>${items}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: {
      "Content-Type": "application/rss+xml; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=600",
    },
  });
}
