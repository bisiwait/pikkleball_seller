import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import {
  GoogleAnalyticsPageViewTracker,
  GoogleAnalyticsScripts,
} from "@/components/shared/google-analytics";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import { SiteJsonLdScripts } from "@/components/seo/site-jsonld-scripts";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import "./globals.css";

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
  const googleVerification =
    process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION?.trim() ||
    "i9thrc0QL006aaoCJIg-l5GnVnIK0009sygQhmMg2S4";

  const title = isJapan
    ? "PBprice JP — ピックルボールパドル価格比較"
    : "PBprice — Sports Gear Price Comparison";
  const description = isJapan
    ? "Amazon.co.jp・楽天市場のピックルボールパドル最安値・価格比較。スペック・プレースタイル・セール情報。"
    : "Compare prices for pickleball paddles and other sports gear across retailers.";

  return {
    metadataBase: new URL(origin),
    title: {
      default: title,
      template: isJapan ? "%s | PBprice JP" : "%s | PBprice",
    },
    description,
    robots: { index: true, follow: true },
    openGraph: {
      title,
      description,
      siteName: isJapan ? "PBprice JP" : "PBprice",
      locale: isJapan ? "ja_JP" : "en_US",
      type: "website",
      images: [
        {
          url: "/opengraph-image",
          width: 1200,
          height: 630,
          alt: isJapan
            ? "PBprice JP — ピックルボールパドル価格比較"
            : "PBprice — pickleball paddle price comparison",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["/opengraph-image"],
    },
    ...(googleVerification
      ? { verification: { google: googleVerification } }
      : {}),
    alternates: {
      types: {
        "application/rss+xml": [
          {
            url: "/feed/deals.xml",
            title: isJapan ? "PBprice JP セール速報" : "PBprice Paddle Deals",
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
        {market === "jp" ? <SiteJsonLdScripts /> : null}
      </head>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        <GoogleAnalyticsPageViewTracker />
      </body>
    </html>
  );
}
