import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { SiteHeader } from "@/components/shared/site-header";
import { SiteFooter } from "@/components/shared/site-footer";
import "./globals.css";

/** Remove after AvantLink site ownership verification (application 1653229). */
const AVANTLINK_VERIFY_SCRIPT =
  "http://classic.avantlink.com/affiliate_app_confirm.php?mode=js&authResponse=6c8060a91d42b73ee36d4aa59a3677c70d863a7a";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "GearCompare — Sports Gear Price Comparison",
  description:
    "Compare prices for pickleball paddles and other sports gear across retailers.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="ja"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        {/* AvantLink expects this exact tag in page source (not next/script). */}
        <script type="text/javascript" src={AVANTLINK_VERIFY_SCRIPT} />
      </head>
      <body className="flex min-h-full flex-col bg-zinc-50 text-zinc-900">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
