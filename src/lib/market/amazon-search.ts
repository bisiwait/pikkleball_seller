import { isAmazonJpSearchUrl } from "@/lib/market/amazon-jp";
import { isAmazonUsSearchUrl } from "@/lib/market/amazon-us";

export function isAmazonSearchUrl(url: string): boolean {
  return isAmazonJpSearchUrl(url) || isAmazonUsSearchUrl(url);
}
