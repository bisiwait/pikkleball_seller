/**
 * Maps Shopify product handles to gear slugs per retailer brand.
 * Add entries here when automatic matching is insufficient.
 */
export const GEAR_PRODUCT_MAP: Record<string, Record<string, string>> = {
  "Six Zero": {
    "double-black-diamond": "six-zero-double-black-diamond-16mm",
    ruby: "six-zero-ruby-16mm",
  },
  "Vatic Pro": {
    prism: "vatic-pro-prism-flash-16mm",
  },
};

/**
 * Shopify stores to sync. `retailerName` must match `retailers.name` in Supabase.
 */
export const SHOPIFY_STORES = [
  {
    storeUrl: "https://www.sixzeropickleball.com",
    retailerName: "Six Zero",
  },
  {
    storeUrl: "https://vaticpro.com",
    retailerName: "Vatic Pro",
  },
] as const;

export interface ShopifyStoreConfig {
  storeUrl: string;
  retailerName: string;
}
