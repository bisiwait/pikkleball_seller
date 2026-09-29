/** Domain property in Search Console (covers jp.pbprice.com). */
export const GSC_DOMAIN_RESOURCE_ID = "sc-domain:pbprice.com";

export function buildGscUrlInspectionLink(pageUrl: string): string {
  const resourceId = encodeURIComponent(GSC_DOMAIN_RESOURCE_ID);
  const id = encodeURIComponent(pageUrl);
  return `https://search.google.com/search-console/inspect?resource_id=${resourceId}&id=${id}`;
}

export interface GscPriorityPage {
  id: string;
  title: string;
  url: string;
}

export function getGscPriorityPages(origin: string): GscPriorityPage[] {
  const base = origin.replace(/\/$/, "");
  return [
    {
      id: "catalog",
      title: "カタログ（最重要）",
      url: `${base}/pickleball`,
    },
    {
      id: "deals",
      title: "セール一覧",
      url: `${base}/pickleball/deals`,
    },
    {
      id: "compare",
      title: "比較ページ",
      url: `${base}/pickleball/compare`,
    },
  ];
}

export const GSC_HOME = "https://search.google.com/search-console?resource_id=sc-domain%3Apbprice.com";
export const BING_WEBMASTER = "https://www.bing.com/webmasters/home";
