import { ImageResponse } from "next/og";
import type { SiteMarket } from "@/lib/market/types";

export const siteOgSize = { width: 1200, height: 630 };

const gradientBg =
  "linear-gradient(135deg, #0f172a 0%, #134e4a 42%, #115e59 100%)";

function OgShell({
  badge,
  headline,
  subline,
  footer,
}: {
  badge: string;
  headline: string;
  subline: string;
  footer: string;
}) {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "56px 64px",
        background: gradientBg,
        color: "#ffffff",
        fontFamily:
          '"Hiragino Sans", "Noto Sans JP", "Yu Gothic", system-ui, sans-serif',
      }}
    >
      <div
        style={{
          alignSelf: "flex-start",
          borderRadius: 999,
          background: "#14b8a6",
          padding: "12px 28px",
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: "0.04em",
        }}
      >
        {badge}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div
          style={{
            fontSize: 76,
            fontWeight: 800,
            lineHeight: 1.08,
            letterSpacing: "-0.02em",
          }}
        >
          {headline}
        </div>
        <div
          style={{
            fontSize: 40,
            fontWeight: 600,
            lineHeight: 1.25,
            color: "#ccfbf1",
            maxWidth: 1000,
          }}
        >
          {subline}
        </div>
      </div>
      <div
        style={{
          fontSize: 30,
          fontWeight: 700,
          color: "#99f6e4",
          letterSpacing: "0.06em",
        }}
      >
        {footer}
      </div>
    </div>
  );
}

export function buildDiagnosisOgImage() {
  return new ImageResponse(
    (
      <OgShell
        badge="パドル診断"
        headline="パドル診断"
        subline="6つの質問で、あなたに合う3本"
        footer="PBprice JP"
      />
    ),
    siteOgSize,
  );
}

export function buildDefaultSiteOgImage(market: SiteMarket) {
  if (market === "jp") {
    return new ImageResponse(
      (
        <OgShell
          badge="ピックルボール"
          headline="PBprice JP"
          subline="パドル最安値・価格比較（楽天・Amazon）"
          footer="jp.pbprice.com"
        />
      ),
      siteOgSize,
    );
  }

  return new ImageResponse(
    (
      <OgShell
        badge="Pickleball"
        headline="PBprice"
        subline="Compare paddle prices across retailers"
        footer="pbprice.com"
      />
    ),
    siteOgSize,
  );
}