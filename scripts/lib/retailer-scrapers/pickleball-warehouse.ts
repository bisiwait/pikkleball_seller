import type { RetailerSeed } from "../../data/retailers.seed";
import { PICKLEBALL_WAREHOUSE_CATEGORY_URLS } from "../../data/mall-scrape.config";
import {
  dedupeProducts,
  fetchHtml,
  parsePickleballWarehouseHtml,
} from "./mall-html";
import type { RetailerScraper, ScrapeResult } from "./types";

export class PickleballWarehouseScraper implements RetailerScraper {
  async scrape(seed: RetailerSeed): Promise<ScrapeResult> {
    const listings = [];

    for (const url of PICKLEBALL_WAREHOUSE_CATEGORY_URLS) {
      const html = await fetchHtml(url);
      listings.push(...parsePickleballWarehouseHtml(html, seed.base_url));
      await sleep(250);
    }

    const products = dedupeProducts(listings);

    return {
      products,
      source: `pickleball-warehouse:html (${PICKLEBALL_WAREHOUSE_CATEGORY_URLS.length} pages, ${products.length} listings)`,
    };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
