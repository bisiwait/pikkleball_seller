import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import {
  GoogleAnalyticsPageViewTracker,
  GoogleAnalyticsScripts,
} from "@/components/shared/google-analytics";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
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

  return {
    metadataBase: new URL(origin),
    title: isJapan
      ? "PBprice JP — ピックルボール価格比較"
      : "PBprice — Sports Gear Price Comparison",
    description: isJapan
      ? "ピックルボールパドルの国内最安値・価格比較。Amazon.co.jp・楽天市場など。"
      : "Compare prices for pickleball paddles and other sports gear across retailers.",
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
