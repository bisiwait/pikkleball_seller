"use client";

import { CompareProvider } from "@/components/compare/compare-provider";
import { CompareTray } from "@/components/compare/compare-tray";
import type { SiteMarket } from "@/lib/market/types";

interface CompareShellProps {
  children: React.ReactNode;
  siteMarket: SiteMarket;
}

export function CompareShell({ children, siteMarket }: CompareShellProps) {
  return (
    <CompareProvider>
      {children}
      <CompareTray siteMarket={siteMarket} />
    </CompareProvider>
  );
}
