/**
 * Canonical list of server env vars for affiliate / cron / ops.
 * Used by scripts/check-affiliate-env.ts and docs — keep in sync with Vercel Production.
 */

export type AffiliateEnvScope = "intl" | "jp" | "ops" | "build";

export interface AffiliateEnvSpec {
  envKey: string;
  description: string;
  scopes: AffiliateEnvScope[];
  /** Retailers whose redirect uses this env (via AFF_ID or special handling). */
  retailers?: readonly string[];
  /** Must be set on www.pbprice.com Production for paid outbound clicks. */
  requiredIntlProduction?: boolean;
  /** All keys in the group must be set (e.g. ValueCommerce sid + pid). */
  companionEnvKeys?: readonly string[];
  vercelHint?: string;
}

export const AFFILIATE_ENV_SPECS: readonly AffiliateEnvSpec[] = [
  {
    envKey: "AFFILIATE_AMAZON_TAG",
    description: "Amazon Associates tag (amazon.com)",
    scopes: ["intl"],
    retailers: ["Amazon"],
    requiredIntlProduction: true,
    vercelHint: "Associates → Account → Tracking ID",
  },
  {
    envKey: "AFFILIATE_AMAZON_JP_TAG",
    description: "Amazon アソシエイト tag (amazon.co.jp)",
    scopes: ["jp"],
    retailers: ["Amazon.co.jp"],
    vercelHint: "Used by sync:jp bootstrap when PA-API unavailable",
  },
  {
    envKey: "AFFILIATE_PICKLEBALL_CENTRAL",
    description: "Pickleball Central affiliate ID",
    scopes: ["intl"],
    retailers: ["Pickleball Central"],
    requiredIntlProduction: false,
  },
  {
    envKey: "AFFILIATE_PICKLEBALL_WAREHOUSE",
    description: "Pickleball Warehouse affiliate ID",
    scopes: ["intl"],
    retailers: ["Pickleball Warehouse"],
    requiredIntlProduction: false,
  },
  {
    envKey: "AFFILIATE_JUSTPADDLES",
    description: "JustPaddles affiliate ID",
    scopes: ["intl"],
    retailers: ["JustPaddles"],
    requiredIntlProduction: false,
  },
  {
    envKey: "AFFILIATE_PICKLEBALL_SUPERSTORE",
    description: "Pickleball Superstore referral ID",
    scopes: ["intl"],
    retailers: ["Pickleball Superstore"],
    requiredIntlProduction: false,
  },
  {
    envKey: "AFFILIATE_SIX_ZERO",
    description: "Six Zero DTC referral (?ref=)",
    scopes: ["intl"],
    retailers: ["Six Zero"],
    requiredIntlProduction: false,
  },
  {
    envKey: "AMAZON_PA_API_ACCESS_KEY",
    description: "Amazon PA-API 5.0 access key (JP + US search sync)",
    scopes: ["jp", "intl"],
    vercelHint: "Associates → Product Advertising API",
  },
  {
    envKey: "AMAZON_PA_API_SECRET_KEY",
    description: "Amazon PA-API 5.0 secret key",
    scopes: ["jp", "intl"],
    companionEnvKeys: ["AMAZON_PA_API_ACCESS_KEY"],
  },
  {
    envKey: "AFFILIATE_RAKUTEN_ID",
    description: "楽天アフィリエイト ID (hgc deep link)",
    scopes: ["jp"],
    retailers: ["楽天市場"],
  },
  {
    envKey: "VALUECOMMERCE_SID",
    description: "ValueCommerce site ID (Yahoo!ショッピング)",
    scopes: ["jp"],
    retailers: ["Yahoo!ショッピング"],
    companionEnvKeys: ["VALUECOMMERCE_YAHOO_PID"],
  },
  {
    envKey: "VALUECOMMERCE_YAHOO_PID",
    description: "ValueCommerce Yahoo program PID",
    scopes: ["jp"],
    retailers: ["Yahoo!ショッピング"],
    companionEnvKeys: ["VALUECOMMERCE_SID"],
  },
  {
    envKey: "X_API_KEY",
    description: "X API consumer key",
    scopes: ["ops", "intl"],
    companionEnvKeys: [
      "X_API_SECRET",
      "X_ACCESS_TOKEN",
      "X_ACCESS_TOKEN_SECRET",
    ],
    vercelHint: "Required for automated intl deal posts (Vercel Cron)",
  },
  {
    envKey: "X_API_SECRET",
    description: "X API consumer secret",
    scopes: ["ops", "intl"],
    companionEnvKeys: [
      "X_API_KEY",
      "X_ACCESS_TOKEN",
      "X_ACCESS_TOKEN_SECRET",
    ],
  },
  {
    envKey: "X_ACCESS_TOKEN",
    description: "X OAuth access token",
    scopes: ["ops", "intl"],
    companionEnvKeys: [
      "X_API_KEY",
      "X_API_SECRET",
      "X_ACCESS_TOKEN_SECRET",
    ],
  },
  {
    envKey: "X_ACCESS_TOKEN_SECRET",
    description: "X OAuth access token secret",
    scopes: ["ops", "intl"],
    companionEnvKeys: [
      "X_API_KEY",
      "X_API_SECRET",
      "X_ACCESS_TOKEN",
    ],
  },
  {
    envKey: "CRON_SECRET",
    description: "Bearer token for /api/cron/* (Vercel injects on Pro)",
    scopes: ["ops"],
    vercelHint: "Project → Settings → Cron Jobs",
  },
  {
    envKey: "REVALIDATE_SECRET",
    description: "POST /api/revalidate after price sync",
    scopes: ["ops", "build"],
    vercelHint: "Optional; falls back to CRON_SECRET",
  },
  {
    envKey: "AVANTLINK_VERIFY_AUTH_RESPONSE",
    description: "One-time AvantLink site verification (layout script)",
    scopes: ["intl"],
    vercelHint: "Remove after merchant approval",
  },
] as const;

/** retailers.name → env var (redirect /api/redirect). */
export function buildRetailerAffiliateEnvMap(): Record<string, string> {
  const map: Record<string, string> = {};

  for (const spec of AFFILIATE_ENV_SPECS) {
    if (!spec.retailers?.length) continue;
    for (const retailer of spec.retailers) {
      map[retailer] = spec.envKey;
    }
  }

  return map;
}

export function intlProductionAffiliateSpecs(): AffiliateEnvSpec[] {
  return AFFILIATE_ENV_SPECS.filter(
    (spec) => spec.scopes.includes("intl") && spec.retailers?.length,
  );
}

export function isEnvConfigured(key: string): boolean {
  return Boolean(process.env[key]?.trim());
}

export function isSpecConfigured(spec: AffiliateEnvSpec): boolean {
  if (!isEnvConfigured(spec.envKey)) return false;
  if (!spec.companionEnvKeys?.length) return true;
  return spec.companionEnvKeys.every((key) => isEnvConfigured(key));
}
