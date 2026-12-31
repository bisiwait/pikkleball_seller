import type { SiteMarket } from "@/lib/market/types";

export const SITE_OG_IMAGE_PATH = "/opengraph-image";

export function siteOgImageMetadata(market: SiteMarket) {
  const alt =
    market === "jp"
      ? "PBprice JP — ピックルボールパドル価格比較"
      : "PBprice — pickleball paddle price comparison";
  return {
    openGraphImages: [
      {
        url: SITE_OG_IMAGE_PATH,
        width: 1200,
        height: 630,
        alt,
      },
    ],
    twitterImages: [SITE_OG_IMAGE_PATH],
  };
}