/**
 * Local check: guide list prices match product pages (same DB path).
 * Usage: npx tsx scripts/verify-guide-prices.ts --port 3456
 */

const port = process.argv.includes("--port")
  ? Number(process.argv[process.argv.indexOf("--port") + 1])
  : 3000;
const base = `http://127.0.0.1:${port}`;
const hostHeader = { Host: "jp.pbprice.com" };

async function main() {
  const guideRes = await fetch(`${base}/pickleball/guide/osusume`, {
    headers: hostHeader,
  });
  if (!guideRes.ok) {
    throw new Error(`Guide HTTP ${guideRes.status}`);
  }
  const guideHtml = await guideRes.text();

  const redirectCount = (guideHtml.match(/\/api\/redirect\//g) ?? []).length;
  const priceCount = (guideHtml.match(/最安値/g) ?? []).length;

  const slugPriceRe =
    /href="\/pickleball\/([^"]+)"[\s\S]*?最安値\s+([^〜]+)〜[\s\S]*?href="\/api\/redirect\/([^"]+)"/g;
  const entries: { slug: string; guidePrice: string; priceId: string }[] = [];
  let match: RegExpExecArray | null;
  while ((match = slugPriceRe.exec(guideHtml)) !== null) {
    const slug = match[1];
    if (
      slug === "deals" ||
      slug === "brand" ||
      slug === "compare" ||
      slug === "guide" ||
      slug === "list" ||
      slug.includes("/")
    ) {
      continue;
    }
    if (!entries.some((e) => e.slug === slug)) {
      entries.push({
        slug,
        guidePrice: match[2].trim(),
        priceId: match[3],
      });
    }
  }

  let ok = 0;
  const failures: string[] = [];

  for (const entry of entries) {
    const prodRes = await fetch(`${base}/pickleball/${entry.slug}`, {
      headers: hostHeader,
    });
    if (!prodRes.ok) {
      failures.push(`${entry.slug}: product HTTP ${prodRes.status}`);
      continue;
    }
    const prodHtml = await prodRes.text();
    const hero =
      prodHtml.match(/text-3xl font-bold">\s*([^<]+)\s*</)?.[1]?.trim() ??
      null;
    const redirectOnProduct = prodHtml.includes(
      `/api/redirect/${entry.priceId}`,
    );
    const priceSeen =
      prodHtml.includes(entry.guidePrice) ||
      (hero !== null && hero === entry.guidePrice);
    if (priceSeen && redirectOnProduct) {
      ok += 1;
    } else {
      failures.push(
        `${entry.slug}: guide=${entry.guidePrice} hero=${hero ?? "n/a"} redirectMatch=${redirectOnProduct}`,
      );
    }
  }

  console.log(
    JSON.stringify(
      {
        guide: "osusume",
        paddlesWithPriceAndCta: entries.length,
        redirectLinksInHtml: redirectCount,
        priceLabelsInHtml: priceCount,
        matchedProductPages: ok,
        failures,
      },
      null,
      2,
    ),
  );

  if (failures.length > 0 || entries.length < 4) {
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});