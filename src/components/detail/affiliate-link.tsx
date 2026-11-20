"use client";

import Link from "next/link";
import { trackOutboundClick } from "@/lib/analytics/events";

export type AffiliatePageType =
  | "product"
  | "catalog"
  | "compare"
  | "mobile_bar"
  | "price_table"
  | "guide";

interface AffiliateLinkProps {
  priceId: string;
  gearSlug?: string;
  retailerName?: string;
  pageType: AffiliatePageType;
  className?: string;
  children: React.ReactNode;
  label?: string;
}

export function AffiliateLink({
  priceId,
  gearSlug,
  retailerName,
  pageType,
  className,
  children,
  label,
}: AffiliateLinkProps) {
  return (
    <Link
      href={`/api/redirect/${priceId}`}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() =>
        trackOutboundClick({
          priceId,
          gearSlug,
          retailerName,
          pageType,
          label,
        })
      }
    >
      {children}
    </Link>
  );
}
