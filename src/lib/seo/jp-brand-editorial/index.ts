import { JP_BRAND_EDITORIAL_DIADEM } from "@/lib/seo/jp-brand-editorial/diadem";
import { JP_BRAND_EDITORIAL_GEARBOX } from "@/lib/seo/jp-brand-editorial/gearbox";
import { JP_BRAND_EDITORIAL_HEAD } from "@/lib/seo/jp-brand-editorial/head";
import { JP_BRAND_EDITORIAL_JOOLA } from "@/lib/seo/jp-brand-editorial/joola";
import { JP_BRAND_EDITORIAL_PADDLETEK } from "@/lib/seo/jp-brand-editorial/paddletek";
import { JP_BRAND_EDITORIAL_SELKIRK } from "@/lib/seo/jp-brand-editorial/selkirk";
import { JP_BRAND_EDITORIAL_SIX_ZERO } from "@/lib/seo/jp-brand-editorial/six-zero";
import { JP_BRAND_EDITORIAL_WILSON } from "@/lib/seo/jp-brand-editorial/wilson";
import type { GuideEditorialContent } from "@/lib/seo/jp-guide-editorial/types";

const BY_SLUG: Record<string, GuideEditorialContent> = {
  joola: JP_BRAND_EDITORIAL_JOOLA,
  selkirk: JP_BRAND_EDITORIAL_SELKIRK,
  "six-zero": JP_BRAND_EDITORIAL_SIX_ZERO,
  diadem: JP_BRAND_EDITORIAL_DIADEM,
  head: JP_BRAND_EDITORIAL_HEAD,
  wilson: JP_BRAND_EDITORIAL_WILSON,
  paddletek: JP_BRAND_EDITORIAL_PADDLETEK,
  gearbox: JP_BRAND_EDITORIAL_GEARBOX,
};

export const BRAND_EDITORIAL_FAQ_PATHS: readonly string[] = [
  "/pickleball/brand/joola",
  "/pickleball/brand/selkirk",
  "/pickleball/brand/six-zero",
  "/pickleball/brand/diadem",
  "/pickleball/brand/head",
  "/pickleball/brand/wilson",
  "/pickleball/brand/paddletek",
  "/pickleball/brand/gearbox",
];

export function getBrandEditorial(slug: string): GuideEditorialContent | null {
  return BY_SLUG[slug] ?? null;
}