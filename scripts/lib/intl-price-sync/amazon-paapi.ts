import { createHash, createHmac } from "node:crypto";
import type { ExternalProductInput } from "../../../src/lib/matching/matcher";
import { MIN_US_PADDLE_PRICE_USD } from "./constants";

const HOST = "webservices.amazon.com";
const REGION = "us-east-1";
const SERVICE = "ProductAdvertisingAPI";
const TARGET =
  "com.amazon.paapi5.v1.ProductAdvertisingAPIv1.SearchItems";
const PATH = "/paapi5/searchitems";

export interface AmazonUsPaApiConfig {
  accessKey: string;
  secretKey: string;
  partnerTag: string;
}

/** Same PA-API keys as JP; partner tag is the US Associates tracking ID. */
export function resolveAmazonUsPaApiConfig(): AmazonUsPaApiConfig | null {
  const accessKey = (process.env.AMAZON_PA_API_ACCESS_KEY ?? "").trim();
  const secretKey = (process.env.AMAZON_PA_API_SECRET_KEY ?? "").trim();
  const partnerTag = (process.env.AFFILIATE_AMAZON_TAG ?? "").trim();

  if (!accessKey || !secretKey || !partnerTag) {
    return null;
  }

  return { accessKey, secretKey, partnerTag };
}

interface PaApiPrice {
  Amount?: number;
  Currency?: string;
}

interface PaApiSearchItem {
  ASIN?: string;
  DetailPageURL?: string;
  ItemInfo?: {
    Title?: { DisplayValue?: string };
    ByLineInfo?: {
      Brand?: { DisplayValue?: string };
    };
  };
  Offers?: {
    Listings?: Array<{
      Price?: PaApiPrice;
      Availability?: { Type?: string };
    }>;
  };
}

interface PaApiSearchResponse {
  SearchResult?: { Items?: PaApiSearchItem[] };
  Errors?: Array<{ Code?: string; Message?: string }>;
}

function sha256(content: string): string {
  return createHash("sha256").update(content, "utf8").digest("hex");
}

function hmac(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data, "utf8").digest();
}

function getSignatureKey(
  secretKey: string,
  dateStamp: string,
  regionName: string,
  serviceName: string,
): Buffer {
  const kDate = hmac(`AWS4${secretKey}`, dateStamp);
  const kRegion = hmac(kDate, regionName);
  const kService = hmac(kRegion, serviceName);
  return hmac(kService, "aws4_request");
}

function itemToExternalProduct(
  item: PaApiSearchItem,
): ExternalProductInput | null {
  const listing = item.Offers?.Listings?.[0];
  const price = listing?.Price;
  const amount = price?.Amount;
  const currency = price?.Currency ?? "USD";

  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return null;
  }

  if (currency === "USD" && amount < MIN_US_PADDLE_PRICE_USD) {
    return null;
  }

  const title = item.ItemInfo?.Title?.DisplayValue?.trim();
  const detailUrl = item.DetailPageURL?.trim();
  if (!title || !detailUrl) return null;

  const availability = listing?.Availability?.Type ?? "";
  const inStock = availability === "Now" || availability === "Available";

  return {
    title,
    brand: item.ItemInfo?.ByLineInfo?.Brand?.DisplayValue?.trim(),
    price: Math.round(amount * 100) / 100,
    url: detailUrl,
    inStock,
    currency,
  };
}

export async function searchAmazonUsProducts(
  keywords: string,
  config: AmazonUsPaApiConfig,
): Promise<ExternalProductInput[]> {
  const payload = JSON.stringify({
    Keywords: keywords,
    SearchIndex: "SportingGoods",
    PartnerTag: config.partnerTag,
    PartnerType: "Associates",
    Marketplace: "www.amazon.com",
    ItemCount: 5,
    Resources: [
      "ItemInfo.Title",
      "ItemInfo.ByLineInfo.Brand",
      "Offers.Listings.Price",
      "Offers.Listings.Availability.Type",
    ],
  });

  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const payloadHash = sha256(payload);

  const canonicalHeaders =
    `content-type:application/json; charset=utf-8\n` +
    `host:${HOST}\n` +
    `x-amz-content-sha256:${payloadHash}\n` +
    `x-amz-date:${amzDate}\n` +
    `x-amz-target:${TARGET}\n`;

  const signedHeaders =
    "content-type;host;x-amz-content-sha256;x-amz-date;x-amz-target";

  const canonicalRequest = [
    "POST",
    PATH,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/${REGION}/${SERVICE}/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256(canonicalRequest),
  ].join("\n");

  const signingKey = getSignatureKey(
    config.secretKey,
    dateStamp,
    REGION,
    SERVICE,
  );
  const signature = createHmac("sha256", signingKey)
    .update(stringToSign, "utf8")
    .digest("hex");

  const authorization = [
    `AWS4-HMAC-SHA256 Credential=${config.accessKey}/${credentialScope}`,
    `SignedHeaders=${signedHeaders}`,
    `Signature=${signature}`,
  ].join(", ");

  const response = await fetch(`https://${HOST}${PATH}`, {
    method: "POST",
    headers: {
      "content-type": "application/json; charset=utf-8",
      host: HOST,
      "x-amz-content-sha256": payloadHash,
      "x-amz-date": amzDate,
      "x-amz-target": TARGET,
      Authorization: authorization,
    },
    body: payload,
  });

  const body = (await response.json()) as PaApiSearchResponse;

  if (!response.ok) {
    const message =
      body.Errors?.map((error) => `${error.Code}: ${error.Message}`).join("; ") ??
      `HTTP ${response.status}`;
    throw new Error(`Amazon PA-API (US) search failed: ${message}`);
  }

  const items = body.SearchResult?.Items ?? [];
  const products: ExternalProductInput[] = [];

  for (const item of items) {
    const external = itemToExternalProduct(item);
    if (external) products.push(external);
  }

  return products;
}
