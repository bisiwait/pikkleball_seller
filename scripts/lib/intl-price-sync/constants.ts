/** Minimum listing price (USD) to treat as a paddle, not an accessory. */
export const MIN_US_PADDLE_PRICE_USD = 50;

/** Pause between Amazon PA-API calls (1 req/s limit). */
export const AMAZON_US_API_DELAY_MS = 1100;

/** Max search keywords tried per gear when earlier queries return no listings. */
export const US_SEARCH_KEYWORD_MAX = 3;

/** Minimum matcher score before writing an Amazon.com product URL. */
export const US_LISTING_AUTO_MIN_SCORE = 0.8;

export const INTL_AMAZON_RETAILER_NAME = "Amazon" as const;
