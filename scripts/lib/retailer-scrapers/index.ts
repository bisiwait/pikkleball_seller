import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  detectBrandFromText,
  type ExternalProductInput,
} from "../../../src/lib/matching/matcher";
import type { RetailerSeed } from "../../data/retailers.seed";
import {
  expandProductToImportRows,
  isDemoProduct,
  isPaddleProduct,
  parseShopifyPrice,
  parseShopifyPriceInDollars,
  type ShopifyProduct,
} from "../paddle-catalog";
import { fetchShopifyProducts } from "../shopify-products";
import { PickleballCentralScraper } from "./pickleball-central";
import { PickleballWarehouseScraper } from "./pickleball-warehouse";
import type { RetailerScraper, ScrapeResult } from "./types";

const JP_EXCLUDE_PRODUCT_TYPES = new Set([
  "バッグ",
  "シューズ",
  "ボール",
  "アパレル",
  "アクセサリ",
  "グッズ",
  "ネット",
  "Tシャツ",
]);

const MIN_JP_PADDLE_PRICE_YEN = 10000;

function takeEnglishTitle(title: string): string {
  const english = title.split(" / ")[0]?.trim() ?? title;
  return english
    .replace(/[\u3040-\u30ff\u3400-\u9fff]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function isStorefrontVendor(vendor: string): boolean {
  return /pickleball\s*one/i.test(vendor);
}

function resolveResellerBrand(
  englishTitle: string,
  vendor: string,
): string | undefined {
  if (vendor && !isStorefrontVendor(vendor)) {
    return vendor.trim();
  }

  const fromAlias = detectBrandFromText(englishTitle, []);
  if (fromAlias) return fromAlias;

  const suffix = englishTitle.match(/\s[-–—]\s+([^–—-]+)$/);
  if (suffix?.[1]) return suffix[1].trim();

  const prefix = englishTitle.match(/^([^–—-]+)\s[-–—]\s+/);
  if (prefix?.[1]) return prefix[1].trim();

  return undefined;
}

function japanShopifyProductToListings(
  product: ShopifyProduct,
  baseUrl: string,
): ExternalProductInput[] {
  if (isDemoProduct(product)) return [];
  if (JP_EXCLUDE_PRODUCT_TYPES.has(product.product_type.trim())) return [];

  const englishTitle = takeEnglishTitle(product.title);
  const isPaddleType =
    product.product_type.trim() === "パドル" ||
    product.product_type.toLowerCase().includes("paddle");
  const looksLikeAccessory =
    /\b(cover|case|tape|grip|hat|sock|bag|backpack|towel|net)\b/i.test(
      englishTitle,
    ) || /カバー|ケース|テープ|グリップ|バッグ/.test(product.title);

  if (!isPaddleType && looksLikeAccessory) return [];
  if (!isPaddleType && !/\bpaddle\b/i.test(englishTitle)) return [];
  if (looksLikeAccessory) return [];

  const variant = product.variants.find(
    (candidate) =>
      parseShopifyPrice(candidate.price, "JPY") >= MIN_JP_PADDLE_PRICE_YEN,
  );
  if (!variant) return [];

  return [
    {
      title: englishTitle,
      brand: resolveResellerBrand(englishTitle, product.vendor ?? ""),
      price: parseShopifyPrice(variant.price, "JPY"),
      url: `${baseUrl.replace(/\/$/, "")}/products/${product.handle}`,
      inStock: product.variants.some((candidate) => candidate.available),
      currency: "JPY",
    },
  ];
}

function shopifyProductToListings(
  product: ShopifyProduct,
  seed: RetailerSeed,
): ExternalProductInput[] {
  if (seed.market === "jp") {
    return japanShopifyProductToListings(product, seed.base_url);
  }

  if (!isPaddleProduct(product) || isDemoProduct(product)) {
    return [];
  }

  const brandName = product.vendor?.trim() || "Unknown";
  const rows = expandProductToImportRows(product, brandName, seed.base_url);
  if (rows.length > 0) {
    return rows.map((row) => ({
      title: row.model,
      brand: row.brand,
      price: row.rawPrice,
      url: row.productUrl,
      inStock: row.inStock,
      currency: "USD",
    }));
  }

  const variant = product.variants.find(
    (v) => parseShopifyPriceInDollars(v.price) >= 50,
  );
  if (!variant) return [];

  return [
    {
      title: product.title,
      brand: brandName,
      price: parseShopifyPriceInDollars(variant.price),
      url: `${seed.base_url.replace(/\/$/, "")}/products/${product.handle}`,
      inStock: product.variants.some((v) => v.available),
      currency: "USD",
    },
  ];
}

export class ShopifyProductsJsonScraper implements RetailerScraper {
  async scrape(seed: RetailerSeed): Promise<ScrapeResult> {
    const storeUrl = seed.shopifyBaseUrl ?? seed.base_url;

    let products: ShopifyProduct[];
    try {
      products = await fetchShopifyProducts(storeUrl);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      // Some stores (e.g. JustPaddles) block datacenter IPs or disable products.json.
      if (/\((401|403|404|429)\)/.test(message)) {
        return {
          products: [],
          source: `shopify:${storeUrl}/products.json`,
          skipped: true,
          skipReason: message,
        };
      }
      throw error;
    }

    const listings: ExternalProductInput[] = [];

    for (const product of products) {
      listings.push(...shopifyProductToListings(product, seed));
    }

    return {
      products: listings,
      source: `shopify:${storeUrl}/products.json (${products.length} raw products)`,
    };
  }
}

interface ListingSnapshotFile {
  scrapedAt?: string;
  note?: string;
  products: ExternalProductInput[];
}

export class ListingJsonScraper implements RetailerScraper {
  async scrape(seed: RetailerSeed): Promise<ScrapeResult> {
    if (!seed.listingFile) {
      throw new Error(`listingFile not configured for ${seed.name}`);
    }

    const absolute = resolve(process.cwd(), seed.listingFile);
    const snapshot = JSON.parse(readFileSync(absolute, "utf8")) as ListingSnapshotFile;

    return {
      products: snapshot.products,
      source: `listing-json:${seed.listingFile}${snapshot.scrapedAt ? ` (${snapshot.scrapedAt})` : ""}`,
    };
  }
}

export class NoOpScraper implements RetailerScraper {
  async scrape(seed: RetailerSeed): Promise<ScrapeResult> {
    return {
      products: [],
      source: "none",
      skipped: true,
      skipReason: `No scraper configured for ${seed.name}`,
    };
  }
}

const shopifyScraper = new ShopifyProductsJsonScraper();
const listingJsonScraper = new ListingJsonScraper();
const pickleballCentralScraper = new PickleballCentralScraper();
const pickleballWarehouseScraper = new PickleballWarehouseScraper();
const noOpScraper = new NoOpScraper();

export function getScraperForSeed(seed: RetailerSeed): RetailerScraper {
  switch (seed.scraper) {
    case "shopify":
      return shopifyScraper;
    case "listing-json":
      return listingJsonScraper;
    case "pickleball-central":
      return pickleballCentralScraper;
    case "pickleball-warehouse":
      return pickleballWarehouseScraper;
    case "none":
    default:
      return noOpScraper;
  }
}
