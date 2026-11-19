import type { ExternalProductInput } from "../../../src/lib/matching/matcher";
import { MIN_JP_PADDLE_PRICE_YEN } from "./constants";
import { sanitizeRakutenKeyword } from "./gear-search";

const SEARCH_ENDPOINT =
  "https://openapi.rakuten.co.jp/ichibams/api/IchibaItem/Search/20260701";

export interface RakutenApiConfig {
  applicationId: string;
  accessKey: string;
  affiliateId: string | null;
}

export function resolveRakutenApiConfig(): RakutenApiConfig | null {
  const applicationId = (process.env.RAKUTEN_APPLICATION_ID ?? "").trim();
  const accessKey = (process.env.RAKUTEN_ACCESS_KEY ?? "").trim();
  const affiliateId = (process.env.AFFILIATE_RAKUTEN_ID ?? "").trim();

  if (!applicationId || !accessKey) return null;

  return {
    applicationId,
    accessKey,
    affiliateId: affiliateId || null,
  };
}

/** @deprecated Use resolveRakutenApiConfig */
export function resolveRakutenApplicationId(): string | null {
  return resolveRakutenApiConfig()?.applicationId ?? null;
}

interface RakutenItem {
  itemName?: string;
  itemPrice?: number;
  itemUrl?: string;
  shopName?: string;
}

interface RakutenSearchResponse {
  Items?: RakutenItem[];
  items?: RakutenItem[];
  error?: string;
  error_description?: string;
}

function itemToExternalProduct(item: RakutenItem): ExternalProductInput | null {
  const title = item.itemName?.trim();
  const url = item.itemUrl?.trim();
  const price = item.itemPrice;

  if (!title || !url || typeof price !== "number" || !Number.isFinite(price)) {
    return null;
  }

  if (price < MIN_JP_PADDLE_PRICE_YEN) {
    return null;
  }

  return {
    title,
    price: Math.round(price),
    url,
    inStock: true,
    currency: "JPY",
  };
}

export async function searchRakutenProducts(
  keyword: string,
  config: RakutenApiConfig,
): Promise<ExternalProductInput[]> {
  const sanitized = sanitizeRakutenKeyword(keyword);
  if (!sanitized) {
    throw new Error("Rakuten search failed: keyword is empty after sanitization");
  }

  const params = new URLSearchParams({
    applicationId: config.applicationId,
    accessKey: config.accessKey,
    keyword: sanitized,
    sort: "+itemPrice",
    hits: "30",
    formatVersion: "2",
    format: "json",
    availability: "1",
    minPrice: String(MIN_JP_PADDLE_PRICE_YEN),
  });

  const response = await fetch(`${SEARCH_ENDPOINT}?${params.toString()}`, {
    headers: {
      Accept: "application/json",
      "User-Agent": "PBPrice/1.0",
      Origin: "https://jp.pbprice.com",
      Referer: "https://jp.pbprice.com/",
      accessKey: config.accessKey,
    },
  });

  const body = (await response.json()) as RakutenSearchResponse & {
    errors?: { errorMessage?: string };
  };

  if (!response.ok || body.error || body.errors?.errorMessage) {
    const message =
      body.error_description ??
      body.error ??
      body.errors?.errorMessage ??
      `HTTP ${response.status}`;
    throw new Error(`Rakuten search failed: ${message}`);
  }

  const rows = body.Items ?? body.items ?? [];
  const products: ExternalProductInput[] = [];

  for (const item of rows) {
    const external = itemToExternalProduct(item);
    if (external) products.push(external);
  }

  return products;
}
