import { ImageResponse } from "next/og";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import { getPickleballCatalog } from "@/lib/data/gears";
import { formatPrice } from "@/lib/format";
import { getSiteMarket } from "@/lib/market/server";
import type { SiteMarket } from "@/lib/market/types";
import { getDestinationCountry } from "@/lib/shipping/server";
import { parseCompareSlugs } from "@/lib/share/gear-share";
import type { GearWithPrices } from "@/types/gear";

export const compareOgSize = { width: 1200, height: 630 };

const COPY = {
  jp: {
    badge: "パドル比較",
    priceLabel: "概算最安",
    footer: "jp.pbprice.com",
  },
  intl: {
    badge: "Paddle Comparison",
    priceLabel: "Best price",
    footer: "pbprice.com",
  },
} as const;

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}

function buildCompareColumns(
  gears: GearWithPrices[],
  market: SiteMarket,
  destination: Awaited<ReturnType<typeof getDestinationCountry>>,
) {
  const copy = COPY[market];

  return gears.map((gear) => {
    const offer = getMarketLowestOffer(gear, destination, market);
    return {
      brand: gear.brand,
      model: truncate(gear.model, 28),
      price: offer ? formatPrice(offer.effectivePrice, offer.currency) : "—",
      priceLabel: copy.priceLabel,
    };
  });
}

function buildGenericCompareOg(market: SiteMarket) {
  const copy = COPY[market];
  const title =
    market === "jp" ? "最大3本まで比較" : "Compare up to 3 paddles";
  const subtitle =
    market === "jp"
      ? "プレースタイル・世代・素材・最安価格"
      : "Play style, generation, materials, and best price";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px",
          background:
            "linear-gradient(135deg, #111827 0%, #1f2937 45%, #064e3b 100%)",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: "0.08em",
            textTransform: "uppercase",
            color: "#a7f3d0",
          }}
        >
          GearCompare
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              alignSelf: "flex-start",
              borderRadius: 999,
              background: "#10b981",
              padding: "10px 24px",
              fontSize: 24,
              fontWeight: 700,
            }}
          >
            {copy.badge}
          </div>
          <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05 }}>
            {title}
          </div>
          <div style={{ fontSize: 32, color: "#d1fae5" }}>{subtitle}</div>
        </div>
        <div style={{ fontSize: 24, color: "#6ee7b7" }}>{copy.footer}</div>
      </div>
    ),
    compareOgSize,
  );
}

export async function renderCompareOgImage(slugsParam: string | null) {
  const market = await getSiteMarket();
  const destination = await getDestinationCountry();
  const slugs = parseCompareSlugs(slugsParam);

  if (slugs.length < 2) {
    return buildGenericCompareOg(market);
  }

  const catalog = await getPickleballCatalog();
  const gears = slugs
    .map((slug) => catalog.find((gear) => gear.slug === slug))
    .filter((gear): gear is GearWithPrices => gear != null);

  if (gears.length < 2) {
    return buildGenericCompareOg(market);
  }

  const copy = COPY[market];
  const columns = buildCompareColumns(gears, market, destination);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          padding: "56px",
          background:
            "linear-gradient(135deg, #111827 0%, #1f2937 40%, #064e3b 100%)",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 40,
          }}
        >
          <div
            style={{
              fontSize: 26,
              fontWeight: 700,
              letterSpacing: "0.08em",
              textTransform: "uppercase",
              color: "#a7f3d0",
            }}
          >
            GearCompare
          </div>
          <div
            style={{
              borderRadius: 999,
              background: "#10b981",
              padding: "10px 22px",
              fontSize: 22,
              fontWeight: 700,
            }}
          >
            {copy.badge}
          </div>
        </div>

        <div style={{ display: "flex", flex: 1, gap: 24 }}>
          {columns.map((column, index) => (
            <div
              key={`${column.brand}-${column.model}-${index}`}
              style={{
                display: "flex",
                flex: 1,
                flexDirection: "column",
                justifyContent: "space-between",
                borderRadius: 24,
                border: "2px solid rgba(110, 231, 183, 0.35)",
                background: "rgba(255, 255, 255, 0.06)",
                padding: "28px",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                <div
                  style={{
                    fontSize: 20,
                    fontWeight: 700,
                    letterSpacing: "0.1em",
                    textTransform: "uppercase",
                    color: "#6ee7b7",
                  }}
                >
                  {column.brand}
                </div>
                <div
                  style={{
                    fontSize: 34,
                    fontWeight: 800,
                    lineHeight: 1.15,
                  }}
                >
                  {column.model}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div style={{ fontSize: 18, color: "#a7f3d0" }}>
                  {column.priceLabel}
                </div>
                <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1 }}>
                  {column.price}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div
          style={{
            marginTop: 32,
            fontSize: 22,
            color: "#6ee7b7",
            textAlign: "right",
          }}
        >
          {copy.footer}
        </div>
      </div>
    ),
    compareOgSize,
  );
}
