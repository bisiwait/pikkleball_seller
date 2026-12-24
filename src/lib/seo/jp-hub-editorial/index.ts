import { JP_HUB_EDITORIAL_BRAND } from "@/lib/seo/jp-hub-editorial/brand";
import { JP_HUB_EDITORIAL_CATALOG } from "@/lib/seo/jp-hub-editorial/catalog";
import { JP_HUB_EDITORIAL_DEALS } from "@/lib/seo/jp-hub-editorial/deals";
import { JP_HUB_EDITORIAL_GUIDE } from "@/lib/seo/jp-hub-editorial/guide";
import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

const BY_KEY: Record<string, GuideEditorialContent> = {
  catalog: JP_HUB_EDITORIAL_CATALOG,
  guide: JP_HUB_EDITORIAL_GUIDE,
  brand: JP_HUB_EDITORIAL_BRAND,
  deals: JP_HUB_EDITORIAL_DEALS,
};

export const HUB_EDITORIAL_FAQ_PATHS: readonly string[] = [
  "/pickleball",
  "/pickleball/guide",
  "/pickleball/brand",
  "/pickleball/deals",
];

export function getHubEditorial(key: string): GuideEditorialContent | null {
  return BY_KEY[key] ?? null;
}