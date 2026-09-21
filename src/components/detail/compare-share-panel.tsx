"use client";

import type { SiteMarket } from "@/lib/market/types";
import type { ShareContent } from "@/lib/share/gear-share";
import { SharePanel } from "@/components/shared/share-panel";

interface CompareSharePanelProps {
  content: ShareContent;
  siteMarket: SiteMarket;
}

export function CompareSharePanel({
  content,
  siteMarket,
}: CompareSharePanelProps) {
  return <SharePanel content={content} siteMarket={siteMarket} pageType="compare" />;
}
