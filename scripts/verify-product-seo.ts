/**
 * Verify product page feature copy and JSON-LD on local or production.
 *
 *   npx tsx scripts/verify-product-seo.ts --base https://jp.pbprice.com --slug a,b,c
 */

const DEFAULT_SLUGS = [
  "joola-hyperion-cfs-16mm",
  "six-zero-double-black-diamond-16mm",
  "joola-perseus-pro-iv-16mm",
];

function parseArgs(): { base: string; slugs: string[] } {
  const args = process.argv.slice(2);
  let base =
    process.env.PRODUCTION_URL?.trim() ?? "http://127.0.0.1:3456";
  let slugs = [...DEFAULT_SLUGS];

  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--base" && args[i + 1]) {
      base = args[i + 1].replace(/\/$/, "");
      i += 1;
    } else if (args[i] === "--slug" && args[i + 1]) {
      slugs = args[i + 1].split(",").map((s) => s.trim());
      i += 1;
    }
  }

  return { base, slugs };
}

function extractProductJsonLd(html: string): unknown | null {
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(match[1]) as { "@type"?: string };
      if (parsed["@type"] === "Product") return parsed;
    } catch {
      continue;
    }
  }
  return null;
}

function featureNarrativeBody(html: string): string | null {
  const idx = html.indexOf("このパドルの特徴");
  if (idx < 0) return null;
  const end = html.indexOf("スペック", idx + 20);
  const slice = html.slice(idx, end > idx ? end : idx + 4000);
  return slice.replace(/\s+/g, " ").slice(0, 1500);
}

async function runProductSeoVerify() {
  const { base, slugs } = parseArgs();
  const host =
    base.includes("jp.pbprice.com") || base.includes("127.0.0.1")
      ? { Host: "jp.pbprice.com" }
      : undefined;

  const snippets: string[] = [];
  const reports: object[] = [];

  for (const slug of slugs) {
    const res = await fetch(`${base}/pickleball/${slug}`, { headers: host });
    const html = await res.text();
    const jsonLd = extractProductJsonLd(html) as {
      "@type"?: string;
      offers?: {
        price?: number;
        priceCurrency?: string;
        url?: string;
        availability?: string;
      };
    } | null;

    const narrative = featureNarrativeBody(html);
    if (narrative) snippets.push(narrative);

    const offer = jsonLd?.offers;
    const okOffer =
      offer != null &&
      typeof offer.price === "number" &&
      offer.priceCurrency === "JPY" &&
      typeof offer.url === "string" &&
      offer.url.includes("/api/redirect/") &&
      offer.availability === "https://schema.org/InStock";

    reports.push({
      slug,
      http: res.status,
      hasFeatureSection: html.includes("このパドルの特徴"),
      relatedBrand: html.includes("の他のモデル"),
      relatedPrice: html.includes("近い価格帯のモデル"),
      jsonLdProduct: jsonLd?.["@type"] === "Product",
      jsonLdOfferOk: okOffer,
      offerUrl: offer?.url,
      offerPrice: offer?.price,
    });
  }

  const uniqueSnippets = new Set(snippets);
  const narrativesDiffer = uniqueSnippets.size === slugs.length;

  console.log(
    JSON.stringify({ base, narrativesDiffer, reports }, null, 2),
  );

  const allOk = reports.every(
    (r) =>
      (r as { jsonLdOfferOk: boolean }).jsonLdOfferOk &&
      (r as { hasFeatureSection: boolean }).hasFeatureSection,
  );

  if (!narrativesDiffer || !allOk) process.exit(1);
}

runProductSeoVerify().catch((err) => {
  console.error(err);
  process.exit(1);
});