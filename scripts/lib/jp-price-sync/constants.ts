import { JP_AFFILIATE_RETAILER_NAMES } from "../../../src/lib/market/retailers";

/** Minimum listing price (yen) to treat as a paddle, not an accessory. */
export const MIN_JP_PADDLE_PRICE_YEN = 10000;

/** Pause between Amazon PA-API calls (1 req/s limit). */
export const AMAZON_API_DELAY_MS = 1100;

/** Pause between Rakuten Ichiba API calls (stay under rate limits). */
export const RAKUTEN_API_DELAY_MS = 1800;

/** Max search keywords tried per gear when earlier queries return no listings. */
export const JP_SEARCH_KEYWORD_MAX = 3;

/** Minimum matcher score before writing a JP affiliate product URL. */
export const JP_LISTING_AUTO_MIN_SCORE = 0.8;

/** Pause between Yahoo Shopping API calls. */
export const YAHOO_API_DELAY_MS = 1100;

export const JP_SYNC_RETAILER_ORDER = [...JP_AFFILIATE_RETAILER_NAMES] as const;
