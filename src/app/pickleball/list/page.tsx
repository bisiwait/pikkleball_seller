import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { demandBrandRank } from "@/lib/catalog/demand-brands";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import { getPickleballCatalog } from "@/lib/data/gears";
import { formatPrice } from "@/lib/format";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import { findJpBrandPageByName } from "@/lib/seo/jp-brand-pages";
import { japaneseSearchName } from "@/lib/seo/jp-search-name";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  if (market !== "jp") return {};
  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const title = "ピックルボールパドル全モデルの国内価格";
  const description =
    "楽天市場・Amazon.co.jpに価格があるピックルボールパドルを、ブランドごとにすべて並べた一覧です。";
  return {
    title,
    description,
    alternates: { canonical: `${origin}/pickleball/list` },
    openGraph: {
      title,
      description,
      url: `${origin}/pickleball/list`,
      type: "website",
    },
  };
}

export default async function JpPaddleListPage() {
  const market = await getSiteMarket();
  if (market !== "jp") notFound();

  const gears = await getPickleballCatalog();
  const groups = new Map<
    string,
    { brand: string; paddles: { slug: string; name: string; priceLabel: string }[] }
  >();

  for (const gear of gears) {
    const offer = getMarketLowestOffer(gear, "JP", "jp");
    if (!hasShareableJpPrice(offer) || !offer) continue;
    const key = gear.brand.trim().toLowerCase();
    const group = groups.get(key) ?? { brand: gear.brand, paddles: [] };
    group.paddles.push({
      slug: gear.slug,
      name: japaneseSearchName(gear.brand, gear.model) ?? `${gear.brand} ${gear.model}`,
      priceLabel: formatPrice(offer.effectivePrice, offer.currency),
    });
    groups.set(key, group);
  }

  const brands = [...groups.values()].sort(
    (a, b) => demandBrandRank(a.brand) - demandBrandRank(b.brand) || a.brand.localeCompare(b.brand, "ja"),
  );
  const total = brands.reduce((sum, brand) => sum + brand.paddles.length, 0);
  if (total === 0) notFound();

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <p className="text-sm font-medium text-emerald-700">
        <Link href="/pickleball" className="hover:underline">
          パドル一覧
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
        国内で買える全モデル
      </h1>
      <p className="mt-3 leading-relaxed text-zinc-600">
        楽天市場・Amazon.co.jpに今の価格があるピックルボールパドルを、ブランドごとにまとめています。モデル名から各ページの購入先へ進めます。
      </p>
      <p className="mt-2 text-sm text-zinc-500">{total}モデル。</p>
      <div className="mt-8 space-y-10">
        {brands.map((group) => {
          const brandPage = findJpBrandPageByName(group.brand);
          return (
            <section key={group.brand}>
              <h2 className="text-xl font-semibold text-zinc-900">
                {brandPage ? (
                  <Link href={`/pickleball/brand/${brandPage.slug}`} className="hover:underline">
                    {brandPage.ja}（{group.brand}）
                  </Link>
                ) : (
                  group.brand
                )}
              </h2>
              <ul className="mt-3 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
                {group.paddles.map((paddle) => (
                  <li key={paddle.slug}>
                    <Link
                      href={`/pickleball/${paddle.slug}`}
                      className="flex items-baseline justify-between gap-4 px-4 py-3 text-sm hover:bg-emerald-50"
                    >
                      <span className="font-medium text-zinc-900">{paddle.name}</span>
                      <span className="shrink-0 font-semibold text-emerald-700">
                        {paddle.priceLabel}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </div>
  );
}
