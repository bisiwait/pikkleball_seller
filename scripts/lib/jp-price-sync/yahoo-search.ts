import type { ExternalProductInput } from "../../../src/lib/matching/matcher";
import { MIN_JP_PADDLE_PRICE_YEN } from "./constants";
import { sanitizeRakutenKeyword } from "./gear-search";

const SEARCH_ENDPOINT =
  "https://shopping.yahooapis.jp/ShoppingWebService/V3/itemSearch";

export function resolveYahooShoppingAppId(): string | null {
  const appId =
    (process.env.YAHOO_SHOPPING_APP_ID ?? "").trim() ||
    (process.env.YAHOO_APPLICATION_ID ?? "").trim();
  return appId || null;
}

interface YahooShoppingHit {
  name?: string;
  price?: number;
  url?: string;
  inStock?: boolean;
}

interface YahooShoppingSearchResponse {
  hits?: YahooShoppingHit[];
  totalResultsReturned?: number;
  error?: string;
  Description?: string;
}

function hitToExternalProduct(hit: YahooShoppingHit): ExternalProductInput | null {
  const title = hit.name?.trim();
  const url = hit.url?.trim();
  const price = hit.price;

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
    inStock: hit.inStock ?? true,
    currency: "JPY",
  };
}

export async function searchYahooShoppingProducts(
  keyword: string,
  appId: string,
): Promise<ExternalProductInput[]> {
  const sanitized = sanitizeRakutenKeyword(keyword);
  if (!sanitized) {
    throw new Error("Yahoo Shopping search failed: keyword is empty after sanitization");
  }

  const params = new URLSearchParams({
    appid: appId,
    query: sanitized,
    sort: "+price",
    results: "30",
    price_from: String(MIN_JP_PADDLE_PRICE_YEN),
  });

  const response = await fetch(`${SEARCH_ENDPOINT}?${params.toString()}`, {
    headers: { Accept: "application/json", "User-Agent": "PBPrice/1.0" },
  });

  const body = (await response.json()) as YahooShoppingSearchResponse;

  if (!response.ok || body.error) {
    const message =
      body.Description ?? body.error ?? `HTTP ${response.status}`;
    throw new Error(`Yahoo Shopping search failed: ${message}`);
  }

  const products: ExternalProductInput[] = [];

  for (const hit of body.hits ?? []) {
    const external = hitToExternalProduct(hit);
    if (external) products.push(external);
  }

  return products;
}
