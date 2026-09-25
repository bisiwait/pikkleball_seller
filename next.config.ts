import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/vc/g/collect",
        destination: "https://www.google-analytics.com/g/collect",
      },
      {
        source: "/vc/g/collect/:path*",
        destination: "https://www.google-analytics.com/g/collect/:path*",
      },
      {
        source: "/vc/a.js",
        destination: "https://www.googletagmanager.com/gtag/js",
      },
    ];
  },
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 86_400,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.shopify.com",
      },
      {
        protocol: "https",
        hostname: "cdn-mdb.head.com",
      },
      {
        protocol: "https",
        hostname: "cdn11.bigcommerce.com",
      },
      {
        protocol: "https",
        hostname: "m.media-amazon.com",
      },
      {
        protocol: "https",
        hostname: "images-na.ssl-images-amazon.com",
      },
      {
        protocol: "https",
        hostname: "thumbnail.image.rakuten.co.jp",
      },
      {
        protocol: "https",
        hostname: "tshop.r10s.jp",
      },
      {
        protocol: "https",
        hostname: "image.rakuten.co.jp",
      },
    ],
  },
};

export default nextConfig;
