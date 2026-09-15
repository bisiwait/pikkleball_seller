/**
 * Official brand Shopify stores for catalog import.
 * Used by: npm run sync:catalog
 */

export interface BrandCatalogConfig {
  /** Value stored in gears.brand (matches catalog filter options) */
  brandName: string;
  /** Official Shopify store origin, e.g. https://www.sixzeropickleball.com */
  shopifyBaseUrl: string;
  /** Retailers.name — defaults to brandName when omitted */
  retailerName?: string;
  couponCode: string | null;
  discountRate: number;
  affiliateParamTemplate?: string | null;
}

export const BRAND_CATALOG_STORES: BrandCatalogConfig[] = [
  {
    brandName: "Six Zero",
    shopifyBaseUrl: "https://www.sixzeropickleball.com",
    couponCode: null,
    discountRate: 0,
    affiliateParamTemplate: "?ref=gearcompare",
  },
  {
    brandName: "Vatic Pro",
    shopifyBaseUrl: "https://vaticpro.com",
    couponCode: null,
    discountRate: 0,
    affiliateParamTemplate: "?utm_source=gearcompare&utm_medium=affiliate",
  },
  {
    brandName: "Bread & Butter",
    shopifyBaseUrl: "https://www.bnbpickleball.com",
    couponCode: "SAVE10",
    discountRate: 0.1,
  },
  {
    brandName: "Honolulu",
    retailerName: "Honolulu Pickleball Company",
    shopifyBaseUrl: "https://808pickle.com",
    couponCode: null,
    discountRate: 0,
  },
  {
    brandName: "11SIX24",
    shopifyBaseUrl: "https://11six24.com",
    couponCode: null,
    discountRate: 0,
  },
  {
    brandName: "Friday",
    shopifyBaseUrl: "https://fridaypickle.com",
    couponCode: null,
    discountRate: 0,
  },
  {
    brandName: "JOOLA",
    shopifyBaseUrl: "https://www.joola.com",
    couponCode: null,
    discountRate: 0,
  },
  {
    brandName: "Selkirk",
    shopifyBaseUrl: "https://selkirk.com",
    couponCode: null,
    discountRate: 0,
  },
  {
    brandName: "CRBN",
    shopifyBaseUrl: "https://crbnpickleball.com",
    couponCode: null,
    discountRate: 0,
  },
  {
    brandName: "Paddletek",
    shopifyBaseUrl: "https://paddletek.com",
    couponCode: null,
    discountRate: 0,
  },
  {
    brandName: "Gearbox",
    shopifyBaseUrl: "https://gearboxsports.com",
    couponCode: null,
    discountRate: 0,
  },
  {
    brandName: "Diadem",
    shopifyBaseUrl: "https://diademsports.com",
    couponCode: null,
    discountRate: 0,
  },
];
