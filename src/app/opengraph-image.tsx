import { buildDefaultSiteOgImage } from "@/lib/share/site-og";
import { getSiteMarket } from "@/lib/market/server";

export const alt = "PBprice — pickleball paddle price comparison";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image() {
  const market = await getSiteMarket();
  return buildDefaultSiteOgImage(market);
}