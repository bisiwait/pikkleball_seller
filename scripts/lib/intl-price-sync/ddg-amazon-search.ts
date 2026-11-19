/**
 * Parse DuckDuckGo HTML search for amazon.com product URLs (not Amazon direct).
 */

export interface DdgAmazonHit {
  title: string;
  amazonUrl: string;
  asin: string;
}

const UDDG_REGEX = /uddg=([^&"]+)/g;
const RESULT_TITLE_REGEX =
  /class="result__a"[^>]*href="[^"]*uddg=([^"&]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi;

function decodeUddg(value: string): string {
  try {
    return decodeURIComponent(value.replace(/\+/g, "%20"));
  } catch {
    return "";
  }
}

export function extractAsinFromAmazonUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    const host = parsed.hostname.toLowerCase();
    if (host !== "amazon.com" && !host.endsWith(".amazon.com")) {
      return null;
    }
    const match = parsed.pathname.match(
      /\/(?:dp|gp\/product|clp)\/([A-Z0-9]{10})/i,
    );
    return match?.[1]?.toUpperCase() ?? null;
  } catch {
    return null;
  }
}

function stripHtml(text: string): string {
  return text
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

/** Collect amazon.com /dp|clp|gp hits from DDG HTML. */
export function parseDdgAmazonHits(html: string): DdgAmazonHit[] {
  const hits: DdgAmazonHit[] = [];
  const seenAsin = new Set<string>();

  for (const match of html.matchAll(RESULT_TITLE_REGEX)) {
    const uddg = match[1];
    const title = stripHtml(match[2] ?? "");
    const amazonUrl = decodeUddg(uddg);
    const asin = extractAsinFromAmazonUrl(amazonUrl);
    if (!asin || !title || seenAsin.has(asin)) continue;
    seenAsin.add(asin);
    hits.push({ title, amazonUrl, asin });
  }

  for (const match of html.matchAll(UDDG_REGEX)) {
    const amazonUrl = decodeUddg(match[1]);
    const asin = extractAsinFromAmazonUrl(amazonUrl);
    if (!asin || seenAsin.has(asin)) continue;
    seenAsin.add(asin);
    hits.push({
      title: "",
      amazonUrl,
      asin,
    });
  }

  return hits;
}

export async function fetchDdgHtml(query: string): Promise<string> {
  const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
  const response = await fetch(url, {
    headers: {
      "User-Agent":
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      Accept: "text/html",
    },
  });

  if (!response.ok) {
    throw new Error(`DuckDuckGo HTTP ${response.status} for query: ${query}`);
  }

  return response.text();
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
