import type { ExternalProductInput } from "../../../src/lib/matching/matcher";
import { MIN_JP_PADDLE_PRICE_YEN } from "./constants";

const SEARCH_ENDPOINT =
  "https://app.rakuten.co.jp/services/api/IchibaItem/Search/20170706";

export function resolveRakutenApplicationId(): string | null {
  const appId = (process.env.RAKUTEN_APPLICATION_ID ?? "").trim();
  return appId || null;
}

interface RakutenItem {
  itemName?: string;
  itemPrice?: number;
  itemUrl?: string;
  shopName?: string;
}

interface RakutenSearchResponse {
  Items?: Array<{ Item?: RakutenItem }>;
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
  applicationId: string,
): Promise<ExternalProductInput[]> {
  const params = new URLSearchParams({
    applicationId,
    keyword,
    sort: "+itemPrice",
    hits: "10",
    formatVersion: "2",
  });

  const response = await fetch(`${SEARCH_ENDPOINT}?${params.toString()}`, {
    headers: { Accept: "application/json", "User-Agent": "GearCompare/1.0" },
  });

  const body = (await response.json()) as RakutenSearchResponse;

  if (!response.ok || body.error) {
    const message = body.error_description ?? body.error ?? `HTTP ${response.status}`;
    throw new Error(`Rakuten search failed: ${message}`);
  }

  const products: ExternalProductInput[] = [];

  for (const row of body.Items ?? []) {
    const external = itemToExternalProduct(row.Item ?? {});
    if (external) products.push(external);
  }

  return products;
}
