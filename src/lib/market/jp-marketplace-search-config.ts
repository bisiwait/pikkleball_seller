import "server-only";

import { RETAILER_AFFILIATE_ENV } from "@/lib/affiliate";

const AMAZON_JP_RETAILER = "Amazon.co.jp";

/** Production must have affiliate tag before showing Amazon fallback button. */
export function isJpAmazonSearchAffiliateConfigured(): boolean {
  const envKey = RETAILER_AFFILIATE_ENV[AMAZON_JP_RETAILER];
  if (!envKey) return false;
  return Boolean(process.env[envKey]?.trim());
}

export const AMAZON_JP_AFFILIATE_PARAM_TEMPLATE = "?tag=AFF_ID";