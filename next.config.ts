import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/analytics/g/collect",
        destination: "https://www.google-analytics.com/g/collect",
      },
      {
        source: "/analytics/g/collect/:path*",
        destination: "https://www.google-analytics.com/g/collect/:path*",
      },
      {
        source: "/analytics/gtag/js",
        destination: "https://www.googletagmanager.com/gtag/js",
      },
      {
        source: "/analytics/gtag/js/:path*",
        destination: "https://www.googletagmanager.com/gtag/js/:path*",
      },
    ];
  },
  images: {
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
    ],
  },
};

export default nextConfig;
