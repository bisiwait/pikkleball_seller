import Link from "next/link";
import { notFound } from "next/navigation";
import { GearImage } from "@/components/gear/gear-image";
import { getLowestOffer } from "@/lib/catalog/filters";
import { buildPaddleProfile } from "@/lib/catalog/paddle-specs";
import { getPickleballCatalog } from "@/lib/data/gears";
import { formatPrice, formatShape, formatShapeJa } from "@/lib/format";
import { getSiteMarket } from "@/lib/market";
import type { SiteMarket } from "@/lib/market/types";
import { getDestinationCountry } from "@/lib/shipping/server";

interface ComparePageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const COMPARE_ROWS_JP = [
  { key: "playStyle", label: "プレースタイル" },
  { key: "generation", label: "世代" },
  { key: "thickness", label: "コア厚" },
  { key: "shape", label: "形状" },
  { key: "surface", label: "フェイス素材" },
  { key: "core", label: "コア素材" },
  { key: "price", label: "最安価格" },
] as const;

const COMPARE_ROWS_INTL = [
  { key: "playStyle", label: "Play Style" },
  { key: "generation", label: "Generation" },
  { key: "thickness", label: "Core Thickness" },
  { key: "shape", label: "Shape" },
  { key: "surface", label: "Face Material" },
  { key: "core", label: "Core Material" },
  { key: "price", label: "Best Price" },
] as const;

const COPY = {
  jp: {
    back: "← カタログに戻る",
    title: "パドル比較",
    subtitle: "最大3本まで並べて、プレースタイル・世代・素材・価格を比較できます。",
    emptyTitle: "パドル比較",
    emptyBody:
      "商品詳細ページの「比較」ボタン、または「上位3本を比較」から選んでください。",
    browse: "カタログを見る",
    rowHeader: "項目",
    detailSuffix: "の詳細",
  },
  intl: {
    back: "← Back to catalog",
    title: "Paddle Comparison",
    subtitle: "Compare up to 3 paddles by play style, generation, materials, and price.",
    emptyTitle: "Paddle Comparison",
    emptyBody:
      "Choose paddles from a product page Compare button or Compare top 3 on similar paddles.",
    browse: "Browse catalog",
    rowHeader: "Spec",
    detailSuffix: " details",
  },
} as const;

function parseSlugs(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value.join(",") : value;
  return [...new Set(raw.split(",").map((slug) => slug.trim()).filter(Boolean))].slice(
    0,
    3,
  );
}

function getCompareRows(market: SiteMarket) {
  return market === "jp" ? COMPARE_ROWS_JP : COMPARE_ROWS_INTL;
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const params = await searchParams;
  const market = await getSiteMarket();
  const destination = await getDestinationCountry();
  const slugs = parseSlugs(params.slugs);
  const copy = COPY[market];
  const compareRows = getCompareRows(market);

  if (slugs.length < 2) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 py-8">
        <Link
          href="/pickleball"
          className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
        >
          {copy.back}
        </Link>
        <div className="mt-6 rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-16 text-center">
          <h1 className="text-2xl font-semibold text-zinc-900">{copy.emptyTitle}</h1>
          <p className="mt-3 text-sm text-zinc-600">{copy.emptyBody}</p>
          <Link
            href="/pickleball"
            className="mt-6 inline-flex rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            {copy.browse}
          </Link>
        </div>
      </div>
    );
  }

  const catalog = await getPickleballCatalog();
  const gears = slugs
    .map((slug) => catalog.find((gear) => gear.slug === slug))
    .filter((gear): gear is NonNullable<typeof gear> => gear != null);

  if (gears.length < 2) {
    notFound();
  }

  const profiles = gears.map((gear) => ({
    gear,
    profile: buildPaddleProfile(
      {
        brand: gear.brand,
        model: gear.model,
        specs: gear.specs,
      },
      market,
    ),
    offer: getLowestOffer(gear, destination),
  }));

  function cellValue(
    key: (typeof compareRows)[number]["key"],
    index: number,
  ): string {
    const { gear, profile, offer } = profiles[index];
    const formatShapeLabel =
      market === "jp" ? formatShapeJa : formatShape;

    switch (key) {
      case "playStyle":
        return profile.playStyleLabel ?? "—";
      case "generation":
        return profile.generation ?? "—";
      case "thickness":
        return profile.thicknessLabel ?? "—";
      case "shape":
        return (
          profile.shapeLabel ??
          formatShapeLabel(String(gear.specs.shape ?? "—"))
        );
      case "surface":
        return profile.surfaceLabel ?? "—";
      case "core":
        return profile.coreLabel ?? "—";
      case "price":
        return offer
          ? formatPrice(offer.effectivePrice, offer.currency)
          : "—";
      default:
        return "—";
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link
        href="/pickleball"
        className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
      >
        {copy.back}
      </Link>

      <div className="mt-6">
        <h1 className="text-3xl font-semibold tracking-tight text-zinc-900">
          {copy.title}
        </h1>
        <p className="mt-2 text-sm text-zinc-500">{copy.subtitle}</p>
      </div>

      <div className="mt-8 overflow-x-auto rounded-xl border border-zinc-200 bg-white">
        <table className="min-w-full divide-y divide-zinc-200">
          <thead>
            <tr className="bg-zinc-50">
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {copy.rowHeader}
              </th>
              {profiles.map(({ gear }) => (
                <th
                  key={gear.id}
                  className="min-w-[220px] px-4 py-3 text-left align-top"
                >
                  <div className="flex flex-col gap-3">
                    <GearImage
                      imageUrl={gear.image_url}
                      alt={`${gear.brand} ${gear.model}`}
                      brand={gear.brand}
                      className="aspect-[4/3] rounded-lg"
                    />
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                        {gear.brand}
                      </p>
                      <Link
                        href={`/pickleball/${gear.slug}`}
                        className="mt-1 block text-sm font-semibold text-zinc-900 hover:text-emerald-700"
                      >
                        {gear.model}
                      </Link>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-zinc-100">
            {compareRows.map((row) => (
              <tr key={row.key}>
                <th className="px-4 py-3 text-left text-sm font-medium text-zinc-500">
                  {row.label}
                </th>
                {profiles.map(({ gear }, index) => (
                  <td
                    key={`${gear.id}-${row.key}`}
                    className="px-4 py-3 text-sm font-medium text-zinc-900"
                  >
                    {cellValue(row.key, index)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 flex flex-wrap gap-3">
        {profiles.map(({ gear }) => (
          <Link
            key={gear.id}
            href={`/pickleball/${gear.slug}`}
            className="rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
          >
            {market === "jp" ? `${gear.model} の詳細` : `${gear.model}${copy.detailSuffix}`}
          </Link>
        ))}
      </div>
    </div>
  );
}
