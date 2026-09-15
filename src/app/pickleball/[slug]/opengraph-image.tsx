import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { getLowestOffer } from "@/lib/catalog/filters";
import { getGearBySlug } from "@/lib/data/gears";
import { formatPrice, formatPriceRange } from "@/lib/format";
import { DEFAULT_DESTINATION } from "@/lib/shipping/constants";
import {
  getMaxDiscountPercent,
  getThicknessLabel,
} from "@/lib/share/gear-share";

export const runtime = "edge";
export const alt = "Pickleball paddle price comparison";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

interface OgImageProps {
  params: Promise<{ slug: string }>;
}

export default async function OgImage({ params }: OgImageProps) {
  const { slug } = await params;
  const gear = await getGearBySlug(slug);

  if (!gear) {
    notFound();
  }

  const destination = DEFAULT_DESTINATION;
  const bestOffer = getLowestOffer(gear, destination);
  const thickness = getThicknessLabel(gear);
  const discount = getMaxDiscountPercent(bestOffer);
  const priceLabel =
    bestOffer?.usesLandedPrice &&
    bestOffer.landedMin != null &&
    bestOffer.landedMax != null
      ? formatPriceRange(
          bestOffer.landedMin,
          bestOffer.landedMax,
          bestOffer.currency,
        )
      : bestOffer
        ? formatPrice(bestOffer.effectivePrice, bestOffer.currency)
        : "—";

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
          background: "linear-gradient(135deg, #022c22 0%, #064e3b 45%, #065f46 100%)",
          color: "#ffffff",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between" }}>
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
          {discount != null && (
            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: 999,
                background: "#fbbf24",
                color: "#78350f",
                padding: "12px 28px",
                fontSize: 32,
                fontWeight: 800,
              }}
            >
              {discount}% OFF
            </div>
          )}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <div
            style={{
              fontSize: 30,
              fontWeight: 600,
              letterSpacing: "0.12em",
              textTransform: "uppercase",
              color: "#6ee7b7",
            }}
          >
            {gear.brand}
          </div>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.1,
              maxWidth: 900,
            }}
          >
            {gear.model}
          </div>
          {thickness && (
            <div
              style={{
                display: "flex",
                alignSelf: "flex-start",
                borderRadius: 999,
                border: "2px solid #34d399",
                padding: "10px 24px",
                fontSize: 28,
                fontWeight: 600,
                color: "#d1fae5",
              }}
            >
              Core {thickness}
            </div>
          )}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <div
              style={{
                fontSize: 24,
                fontWeight: 600,
                color: "#a7f3d0",
              }}
            >
              概算最安（送料目安込）
            </div>
            <div style={{ fontSize: 80, fontWeight: 800, lineHeight: 1 }}>
              {priceLabel}
            </div>
            {bestOffer?.retailerName && (
              <div style={{ fontSize: 24, color: "#d1fae5" }}>
                via {bestOffer.retailerName}
                {bestOffer.couponCode ? ` · ${bestOffer.couponCode}` : ""}
              </div>
            )}
          </div>
          <div
            style={{
              fontSize: 22,
              color: "#6ee7b7",
              textAlign: "right",
            }}
          >
            pickleball price comparison
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
