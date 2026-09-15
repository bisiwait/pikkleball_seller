import type { ExternalProductInput } from "../../../src/lib/matching/matcher";
import type { RetailerSeed } from "../../data/retailers.seed";

export interface ScrapeResult {
  products: ExternalProductInput[];
  source: string;
  skipped?: boolean;
  skipReason?: string;
}

export interface RetailerScraper {
  scrape(seed: RetailerSeed): Promise<ScrapeResult>;
}
