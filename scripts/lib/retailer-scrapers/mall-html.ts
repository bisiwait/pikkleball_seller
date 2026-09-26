import type { ExternalProductInput } from "../../../src/lib/matching/matcher";

const USER_AGENT = "Mozilla/5.0 GearCompare/1.0";

export async function fetchHtml(url: string): Promise<string> {
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "text/html" },
    redirect: "follow",
  });

  if (!response.ok) {
    throw new Error(`Request failed (${response.status}) for ${url}`);
  }

  return response.text();
}

export function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

export function titleFromProductUrl(url: string): string {
  const slug = decodeURIComponent(url.replace(/\/$/, "").split("/").pop() ?? "");
  return slug
    .replace(/-/g, " ")
    .replace(/\bpickleball paddle\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function dedupeProducts(products: ExternalProductInput[]): ExternalProductInput[] {
  const byUrl = new Map<string, ExternalProductInput>();
  for (const product of products) {
    const key = product.url.replace(/\/$/, "").toLowerCase();
    byUrl.set(key, product);
  }
  return [...byUrl.values()];
}

export function parsePickleballCentralHtml(html: string): ExternalProductInput[] {
  const products: ExternalProductInput[] = [];
  const baseUrl = "https://www.pickleballcentral.com";
  const blockRe =
    /if\(suprprice\s*==\s*0\)\{\s*if\(([\d.]+)\s*!=\s*''\)\{\s*var suprprice\s*=\s*([\d.]+)[\s\S]*?carturl\s*=\s*"([^"]+)"[\s\S]*?Brandname\s*=\s*"([^"]*)"/g;

  for (const match of html.matchAll(blockRe)) {
    const price = Number(match[2]);
    const rawUrl = match[3].replace(/&amp;/g, "&");
    const url = rawUrl.startsWith("http")
      ? rawUrl.trim()
      : `${baseUrl.replace(/\/$/, "")}/${rawUrl.replace(/^\//, "").trim()}`;
    if (!url.includes("pickleballcentral.com") || !Number.isFinite(price) || price < 50) {
      continue;
    }

    let brand = decodeHtmlEntities(match[4]).replace(/^"|"$/g, "").trim();
    if (brand === "6.0 Six Zero") brand = "Six Zero";

    const titleMatch = html.match(
      new RegExp(
        `<a[^>]+href="${url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[\\s\\S]{0,400}?card-title[^>]*>\\s*([^<]+)`,
        "i",
      ),
    );

    products.push({
      title: titleMatch?.[1]?.trim() || titleFromProductUrl(url),
      brand: brand || undefined,
      price,
      url,
      inStock: true,
    });
  }

  return dedupeProducts(products);
}

export function parsePickleballWarehouseHtml(
  html: string,
  baseUrl: string,
): ExternalProductInput[] {
  const products: ExternalProductInput[] = [];
  const cellPattern =
    /<div class="cattable-wrap-cell gtm_impression"[\s\S]*?<\/div>\s*<\/div>\s*<\/div>\s*<\/div>\s*<\/div>/g;

  for (const cell of html.match(cellPattern) ?? []) {
    const name = cell.match(/data-gtm_impression_name="([^"]+)"/)?.[1];
    const priceRaw = cell.match(/data-gtm_impression_price="([^"]+)"/)?.[1];
    const brand = cell.match(/data-gtm_impression_brand="([^"]+)"/)?.[1];
    const href = cell.match(/<a href="\s*([^"]+)"/)?.[1];

    if (!name || !priceRaw || !href) continue;

    const price = Number(priceRaw);
    if (!Number.isFinite(price) || price < 50) continue;

    const url = href.startsWith("http")
      ? href.trim()
      : `${baseUrl.replace(/\/$/, "")}/${href.replace(/^\//, "").trim()}`;

    products.push({
      title: decodeHtmlEntities(name),
      brand: brand?.replace(/ Pickleball$/i, "").trim(),
      price,
      url,
      inStock: !/out of stock|sold out|notify me/i.test(cell),
    });
  }

  return dedupeProducts(products);
}
