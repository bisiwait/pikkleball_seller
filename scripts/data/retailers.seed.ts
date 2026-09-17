/**
 * Retailer master seed definitions.
 * Used by: npm run seed:retailers
 */

import type { ShippingPolicy } from "../../src/lib/shipping/types";
import type { RetailerMarket } from "../../src/lib/market/types";

export interface RetailerSeed {
  name: string;
  market: RetailerMarket;
  base_url: string;
  coupon_code: string | null;
  discount_rate: number | null;
  affiliate_param_template: string | null;
  shipping_policy: ShippingPolicy;
  /** When products.json lives on a different host (e.g. Honolulu → 808pickle.com) */
  shopifyBaseUrl?: string;
  /** Scraper key for scrape-and-match-retailers.ts */
  scraper?:
    | "shopify"
    | "listing-json"
    | "pickleball-central"
    | "pickleball-warehouse"
    | "none";
  /** Relative to repo root — curated listing snapshot when live scrape is unavailable */
  listingFile?: string;
}

const D2C_INTERNATIONAL: ShippingPolicy = {
  ships_to: ["US", "JP"],
  estimates: {
    US: { min: 0, max: 10, currency: "USD", free_over: 100 },
    JP: {
      min: 35,
      max: 55,
      currency: "USD",
      note: "国際便・目安（関税別）",
    },
  },
};

const MALL_INTERNATIONAL: ShippingPolicy = {
  ships_to: ["US", "JP"],
  estimates: {
    US: { min: 0, max: 8, currency: "USD", free_over: 69 },
    JP: {
      min: 25,
      max: 45,
      currency: "USD",
      note: "国際便・目安（関税別）",
    },
  },
};

const US_ONLY: ShippingPolicy = {
  ships_to: ["US"],
  estimates: {
    US: { min: 0, max: 10, currency: "USD", free_over: 75 },
  },
};

/** Japan domestic delivery estimates (tax included on product pages; shipping separate). */
const JP_DOMESTIC: ShippingPolicy = {
  ships_to: ["JP"],
  estimates: {
    JP: {
      min: 550,
      max: 1100,
      currency: "JPY",
      free_over: 11000,
      note: "国内配送・目安（離島除く）",
    },
  },
};

const JP_DOMESTIC_FREE_OVER_30K: ShippingPolicy = {
  ships_to: ["JP"],
  estimates: {
    JP: {
      min: 0,
      max: 880,
      currency: "JPY",
      free_over: 30000,
      note: "3万円以上で送料無料の場合あり",
    },
  },
};

export const RETAILER_SEEDS: RetailerSeed[] = [
  {
    name: "Six Zero",
    market: "intl",
    base_url: "https://www.sixzeropickleball.com",
    coupon_code: "SAVE10",
    discount_rate: 0.1,
    affiliate_param_template: "?ref=AFF_ID",
    shipping_policy: D2C_INTERNATIONAL,
    scraper: "shopify",
  },
  {
    name: "Vatic Pro",
    market: "intl",
    base_url: "https://vaticpro.com",
    coupon_code: "SAVE10",
    discount_rate: 0.1,
    affiliate_param_template: "?utm_source=gearcompare&utm_medium=affiliate",
    shipping_policy: {
      ships_to: ["US", "JP"],
      estimates: {
        US: { min: 0, max: 10, currency: "USD", free_over: 99 },
        JP: {
          min: 35,
          max: 50,
          currency: "USD",
          note: "国際便・目安（関税別）",
        },
      },
    },
    scraper: "shopify",
  },
  {
    name: "Honolulu Pickleball Company",
    market: "intl",
    base_url: "https://honolulupickleballcompany.com",
    shopifyBaseUrl: "https://808pickle.com",
    coupon_code: "SAVE10",
    discount_rate: 0.1,
    affiliate_param_template: null,
    shipping_policy: {
      ships_to: ["US", "JP"],
      estimates: {
        US: { min: 0, max: 12, currency: "USD", free_over: 150 },
        JP: {
          min: 40,
          max: 60,
          currency: "USD",
          note: "ハワイ発・国際便目安（関税別）",
        },
      },
    },
    scraper: "shopify",
  },
  {
    name: "Bread & Butter",
    market: "intl",
    base_url: "https://www.bnbpickleball.com",
    coupon_code: "SAVE10",
    discount_rate: 0.1,
    affiliate_param_template: null,
    shipping_policy: D2C_INTERNATIONAL,
    scraper: "shopify",
  },
  {
    name: "11SIX24",
    market: "intl",
    base_url: "https://11six24.com",
    coupon_code: "SAVE10",
    discount_rate: 0.1,
    affiliate_param_template: null,
    shipping_policy: D2C_INTERNATIONAL,
    scraper: "shopify",
  },
  {
    name: "Friday",
    market: "intl",
    base_url: "https://fridaypickle.com",
    coupon_code: "SAVE10",
    discount_rate: 0.1,
    affiliate_param_template: null,
    shipping_policy: D2C_INTERNATIONAL,
    scraper: "shopify",
  },
  {
    name: "Pickleball Central",
    market: "intl",
    base_url: "https://pickleballcentral.com",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: "?af_id=AFF_ID",
    shipping_policy: MALL_INTERNATIONAL,
    scraper: "pickleball-central",
    listingFile: "scripts/data/scrape-sources/pickleball-central.listings.json",
  },
  {
    name: "Pickleball Warehouse",
    market: "intl",
    base_url: "https://www.pickleballwarehouse.com",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: "?from=AFF_ID",
    shipping_policy: MALL_INTERNATIONAL,
    scraper: "pickleball-warehouse",
    listingFile: "scripts/data/scrape-sources/pickleball-warehouse.listings.json",
  },
  {
    name: "JustPaddles",
    market: "intl",
    base_url: "https://www.justpaddles.com",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: "?aff=AFF_ID",
    shipping_policy: US_ONLY,
    scraper: "shopify",
  },
  {
    name: "Pickleball Superstore",
    market: "intl",
    base_url: "https://pickleballsuperstore.com",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: "?ref=AFF_ID",
    shipping_policy: US_ONLY,
    scraper: "shopify",
  },
  {
    name: "Amazon",
    market: "intl",
    base_url: "https://www.amazon.com",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: "?tag=AFF_ID",
    shipping_policy: {
      ships_to: ["US", "JP"],
      estimates: {
        US: { min: 0, max: 0, currency: "USD", note: "Prime 対象品は送料無料の場合あり" },
        JP: {
          min: 15,
          max: 80,
          currency: "USD",
          note: "出品者・配送方法により大きく異なります",
        },
      },
    },
    scraper: "none",
  },

  // ---------------------------------------------------------------------------
  // Japan domestic retailers (jp.pbprice.com)
  // ---------------------------------------------------------------------------
  {
    name: "Amazon.co.jp",
    market: "jp",
    base_url: "https://www.amazon.co.jp",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: "?tag=AFF_ID",
    shipping_policy: {
      ships_to: ["JP"],
      estimates: {
        JP: {
          min: 0,
          max: 0,
          currency: "JPY",
          note: "Prime 対象品は送料無料の場合あり",
        },
      },
    },
    scraper: "none",
  },
  {
    name: "楽天市場",
    market: "jp",
    base_url: "https://www.rakuten.co.jp",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
  {
    name: "Yahoo!ショッピング",
    market: "jp",
    base_url: "https://shopping.yahoo.co.jp",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
  {
    name: "PayPayモール",
    market: "jp",
    base_url: "https://paypaymall.yahoo.co.jp",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
  {
    name: "デカトロン",
    market: "jp",
    base_url: "https://www.decathlon.co.jp",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
  {
    name: "Pickleball ONE",
    market: "jp",
    base_url: "https://pickleball-jpn.shop",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC_FREE_OVER_30K,
    scraper: "shopify",
  },
  {
    name: "PICKLEMALL",
    market: "jp",
    base_url: "https://www.picklemall.jp",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
  {
    name: "ヨドバシ.com",
    market: "jp",
    base_url: "https://www.yodobashi.com",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: {
      ships_to: ["JP"],
      estimates: {
        JP: {
          min: 0,
          max: 550,
          currency: "JPY",
          free_over: 10000,
          note: "1万円以上で送料無料の場合あり",
        },
      },
    },
    scraper: "none",
  },
  {
    name: "スポーツデポ",
    market: "jp",
    base_url: "https://www.sportsdepo.jp",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
  {
    name: "ゼビオ",
    market: "jp",
    base_url: "https://www.supersports.com",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
  {
    name: "ミズノ",
    market: "jp",
    base_url: "https://jpn.mizuno.com",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
  {
    name: "ヨネックス",
    market: "jp",
    base_url: "https://www.yonex.co.jp",
    coupon_code: null,
    discount_rate: null,
    affiliate_param_template: null,
    shipping_policy: JP_DOMESTIC,
    scraper: "none",
  },
];

export function getRetailerSeed(name: string): RetailerSeed | undefined {
  return RETAILER_SEEDS.find((seed) => seed.name === name);
}
