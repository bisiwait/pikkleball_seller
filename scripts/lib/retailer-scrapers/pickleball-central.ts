import type { RetailerSeed } from "../../data/retailers.seed";
import { PICKLEBALL_CENTRAL_CATEGORY_URLS } from "../../data/mall-scrape.config";
import {
  dedupeProducts,
  fetchHtml,
  parsePickleballCentralHtml,
} from "./mall-html";
import type { RetailerScraper, ScrapeResult } from "./types";

export class PickleballCentralScraper implements RetailerScraper {
  async scrape(_seed: RetailerSeed): Promise<ScrapeResult> {
    const listings = [];

    for (const url of PICKLEBALL_CENTRAL_CATEGORY_URLS) {
      const html = await fetchHtml(url);
      listings.push(...parsePickleballCentralHtml(html));
      await sleep(250);
    }

    const products = dedupeProducts(listings);

    return {
      products,
      source: `pickleball-central:html (${PICKLEBALL_CENTRAL_CATEGORY_URLS.length} pages, ${products.length} listings)`,
    };
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
