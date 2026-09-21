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
