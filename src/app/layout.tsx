import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import {
  GoogleAnalyticsPageViewTracker,
  GoogleAnalyticsScripts,
} from "@/components/shared/google-analytics";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { CompareShell } from "@/components/compare/compare-shell";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import "./globals.css";

/** Set while verifying AvantLink ownership; remove env + this block after approval. */
const AVANTLINK_VERIFY_AUTH_RESPONSE =
  process.env.AVANTLINK_VERIFY_AUTH_RESPONSE?.trim() ?? "";

function AvantLinkVerifyScript() {
  if (!AVANTLINK_VERIFY_AUTH_RESPONSE) return null;

  const src = `http://classic.avantlink.com/affiliate_app_confirm.php?mode=js&authResponse=${AVANTLINK_VERIFY_AUTH_RESPONSE}`;

  // React encodes "&" as "&amp;" in attributes; AvantLink reads raw HTML source.
  return (
    <script
      suppressHydrationWarning
      dangerouslySetInnerHTML={{
        __html: `</script><script type="text/javascript" src="${src}"></script><script>`,
      }}
    />
  );
}

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  const origin = getMarketPublicUrl(market).replace(/\/$/, "");
  const isJapan = market === "jp";

  return {
    metadataBase: new URL(origin),
    title: isJapan
      ? "GearCompare 日本 — ピックルボール価格比較"
      : "GearCompare — Sports Gear Price Comparison",
    description: isJapan
      ? "ピックルボールパドルの国内最安値・価格比較。Amazon.co.jp・楽天市場など。"
      : "Compare prices for pickleball paddles and other sports gear across retailers.",
    alternates: {
      types: {
        "application/rss+xml": [
          {
            url: "/feed/deals.xml",
            title: isJapan ? "GearCompare セール速報" : "GearCompare Paddle Deals",
          },
        ],
      },
    },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const market = await getSiteMarket();

  return (
    <html
      lang={market === "jp" ? "ja" : "en"}
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <GoogleAnalyticsScripts />
        <AvantLinkVerifyScript />
      </head>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <CompareShell siteMarket={market}>
          <SiteHeader />
          <main className="flex-1 pb-24">{children}</main>
          <SiteFooter />
        </CompareShell>
        <GoogleAnalyticsPageViewTracker />
      </body>
    </html>
  );
}
