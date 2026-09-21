import type { Metadata } from "next";
import { GoogleAnalytics } from "@next/third-parties/google";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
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

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
      "https://www.pbprice.com",
  ),
  title: "GearCompare — Sports Gear Price Comparison",
  description:
    "Compare prices for pickleball paddles and other sports gear across retailers.",
};

const gaMeasurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <AvantLinkVerifyScript />
      </head>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
        {gaMeasurementId ? <GoogleAnalytics gaId={gaMeasurementId} /> : null}
      </body>
    </html>
  );
}
