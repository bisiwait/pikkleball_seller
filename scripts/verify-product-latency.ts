/**
 * Fetch sample product URLs sequentially and report status + latency.
 * npx tsx scripts/verify-product-latency.ts --base https://jp.pbprice.com
 */

const SAMPLES = [
  "honolulu-h-12-14mm",
  "honolulu-h-14-pro-16mm",
  "11six24-alpha-hybrid-16mm",
  "11six24-alpha-power-14mm",
  "bread-and-butter-the-artisan-16mm",
  "bread-and-butter-the-original-16mm",
  "crbn-1x-power-series-14mm",
  "crbn-2x-power-series-16mm",
  "friday-aura-paddle-gen-4-16mm",
  "friday-aura-paddle-gen-4-elongated-16mm",
  "vatic-pro-prism-flash-16mm",
  "vatic-pro-prism-includes-paddle-cover-14mm",
  "franklin-c12-signature-13mm",
];

function parseBase(): string {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--base" && args[i + 1]) {
      return args[i + 1].replace(/\/$/, "");
    }
  }
  return "https://jp.pbprice.com";
}

async function runProductLatencyCheck() {
  const base = parseBase();
  const reports: { slug: string; status: number; ms: number }[] = [];

  for (const slug of SAMPLES) {
    const t0 = Date.now();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let status = 0;
    try {
      const res = await fetch(`${base}/pickleball/${slug}`, {
        signal: controller.signal,
        headers: { "User-Agent": "pbprice-latency-check" },
      });
      status = res.status;
      await res.arrayBuffer();
    } catch {
      status = 0;
    } finally {
      clearTimeout(timer);
    }
    reports.push({ slug, status, ms: Date.now() - t0 });
    console.log(slug, status, `${Date.now() - t0}ms`);
  }

  const slow = reports.filter((r) => r.ms > 8000 || r.status === 0);
  if (slow.length > 0) process.exit(1);
}

runProductLatencyCheck().catch((err) => {
  console.error(err);
  process.exit(1);
});