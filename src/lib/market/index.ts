export type { RetailerMarket, SiteMarket } from "./types";
export {
  DEFAULT_SITE_MARKET,
  getMarketPublicUrl,
  JP_SITE_HOSTS,
  MARKET_COOKIE,
  MARKET_LABELS,
  MARKET_SITE_NAMES,
  parseSiteMarket,
} from "./config";
export {
  DEPRECATED_JP_RETAILER_NAMES,
  inferRetailerMarket,
  isJpAffiliateRetailer,
  JP_AFFILIATE_RETAILER_NAMES,
  JP_AFFILIATE_RETAILER_SET,
  JP_DOMESTIC_RETAILER_NAMES,
} from "./retailers";
export { getSiteMarket } from "./server";
