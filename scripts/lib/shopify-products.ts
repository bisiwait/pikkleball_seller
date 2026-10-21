import type { ShopifyProduct } from "./paddle-catalog";

interface ShopifyProductsResponse {
  products?: ShopifyProduct[];
}

const PAGE_DELAY_MS = 800;
const MAX_ATTEMPTS = 5;
const MAX_PAGES = 40;

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

function retryDelayMs(attempt: number, retryAfterHeader: string | null): number {
  const retryAfterSeconds = Number(retryAfterHeader);
  if (Number.isFinite(retryAfterSeconds) && retryAfterSeconds > 0) {
    return Math.min(retryAfterSeconds * 1000, 60_000);
  }
  return 2000 * (attempt + 1);
}

function isRetryableStatus(status: number): boolean {
  return status === 403 || status === 429 || status >= 500;
}

async function fetchShopifyPage(url: string): Promise<ShopifyProduct[]> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    try {
      const response = await fetch(url, {
        headers: {
          Accept: "application/json",
          "Accept-Language": "en-US,en;q=0.9",
          "User-Agent":
            "Mozilla/5.0 (compatible; PBPriceCatalog/1.0; +https://jp.pbprice.com)",
        },
        signal: AbortSignal.timeout(30_000),
      });

      if (isRetryableStatus(response.status)) {
        lastError = new Error(
          `Shopify request failed (${response.status}) for ${url}`,
        );
        if (attempt === MAX_ATTEMPTS - 1) throw lastError;
        await sleep(retryDelayMs(attempt, response.headers.get("retry-after")));
        continue;
      }

      const contentType = response.headers.get("content-type") ?? "";
      if (!response.ok) {
        throw new Error(`Shopify request failed (${response.status}) for ${url}`);
      }

      if (!contentType.includes("application/json")) {
        lastError = new Error(
          `Non-JSON response from ${url} (likely blocked or redirected)`,
        );
        if (attempt === MAX_ATTEMPTS - 1) throw lastError;
        await sleep(retryDelayMs(attempt, null));
        continue;
      }

      const data = (await response.json()) as ShopifyProductsResponse;
      return data.products ?? [];
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const isFinalHttpError =
        message.startsWith("Shopify request failed (") ||
        message.startsWith("Non-JSON response from ");
      if (isFinalHttpError) throw error;

      lastError = error instanceof Error ? error : new Error(message);
      if (attempt === MAX_ATTEMPTS - 1) throw lastError;
      await sleep(retryDelayMs(attempt, null));
    }
  }

  throw lastError ?? new Error(`Shopify request failed for ${url}`);
}

/** Public Shopify products.json, with pauses and retries for 429 / bot walls. */
export async function fetchShopifyProducts(
  storeUrl: string,
): Promise<ShopifyProduct[]> {
  const products: ShopifyProduct[] = [];
  const seenIds = new Set<number>();
  const base = storeUrl.replace(/\/$/, "");

  for (let page = 1; page <= MAX_PAGES; page += 1) {
    await sleep(PAGE_DELAY_MS);

    const url = `${base}/products.json?limit=250&page=${page}`;
    const batch = await fetchShopifyPage(url);
    if (batch.length === 0) break;

    const fresh = batch.filter((product) => !seenIds.has(product.id));
    if (fresh.length === 0) break;

    for (const product of fresh) seenIds.add(product.id);
    products.push(...fresh);

    if (batch.length < 250) break;
  }

  return products;
}
