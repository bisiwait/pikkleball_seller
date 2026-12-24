import { JP_GUIDE_EDITORIAL_16MM } from "@/lib/seo/jp-guide-editorial/16mm";
import { JP_GUIDE_EDITORIAL_BEGINNER } from "@/lib/seo/jp-guide-editorial/beginner";
import { JP_GUIDE_EDITORIAL_BUDGET_15000_25000 } from "@/lib/seo/jp-guide-editorial/budget-15000-25000";
import { JP_GUIDE_EDITORIAL_BUDGET_OVER_25000 } from "@/lib/seo/jp-guide-editorial/budget-over-25000";
import { JP_GUIDE_EDITORIAL_BUDGET_UNDER_15000 } from "@/lib/seo/jp-guide-editorial/budget-under-15000";
import { JP_GUIDE_EDITORIAL_CONTROL } from "@/lib/seo/jp-guide-editorial/control";
import { JP_GUIDE_EDITORIAL_OSUSUME } from "@/lib/seo/jp-guide-editorial/osusume";
import { JP_GUIDE_EDITORIAL_POWER } from "@/lib/seo/jp-guide-editorial/power";
import { JP_GUIDE_EDITORIAL_YASUI } from "@/lib/seo/jp-guide-editorial/yasui";
import { BRAND_EDITORIAL_FAQ_PATHS } from "@/lib/seo/jp-brand-editorial";
import { HUB_EDITORIAL_FAQ_PATHS } from "@/lib/seo/jp-hub-editorial";
import type { GuideEditorialContent, GuideFaqJsonLd } from "@/lib/seo/jp-guide-editorial/types";
import type { GuideEditorialLink, GuideEditorialPart } from "@/lib/seo/jp-guide-editorial/types";

const BY_SLUG: Record<string, GuideEditorialContent> = {
  osusume: JP_GUIDE_EDITORIAL_OSUSUME,
  beginner: JP_GUIDE_EDITORIAL_BEGINNER,
  "under-15000": JP_GUIDE_EDITORIAL_BUDGET_UNDER_15000,
  "15000-25000": JP_GUIDE_EDITORIAL_BUDGET_15000_25000,
  "over-25000": JP_GUIDE_EDITORIAL_BUDGET_OVER_25000,
  "16mm": JP_GUIDE_EDITORIAL_16MM,
  control: JP_GUIDE_EDITORIAL_CONTROL,
  power: JP_GUIDE_EDITORIAL_POWER,
  yasui: JP_GUIDE_EDITORIAL_YASUI,
};

/** Paths that ship page-specific FAQ JSON-LD (omit site-wide FAQPage on these URLs). */
const EDITORIAL_FAQ_PATHS = new Set<string>([
  "/pickleball/guide/osusume",
  "/pickleball/guide/beginner",
  "/pickleball/guide/budget/under-15000",
  "/pickleball/guide/budget/15000-25000",
  "/pickleball/guide/budget/over-25000",
  "/pickleball/guide/16mm",
  "/pickleball/guide/control",
  "/pickleball/guide/power",
  "/pickleball/guide/yasui",
]);

export function getGuideEditorial(slug: string): GuideEditorialContent | null {
  return BY_SLUG[slug] ?? null;
}

const ALL_EDITORIAL_FAQ_PATHS = new Set<string>([
  ...EDITORIAL_FAQ_PATHS,
  ...BRAND_EDITORIAL_FAQ_PATHS,
  ...HUB_EDITORIAL_FAQ_PATHS,
]);

export function shouldOmitSiteWideFaqJsonLd(pathname: string): boolean {
  const normalized =
    pathname.length > 1 && pathname.endsWith("/")
      ? pathname.slice(0, -1)
      : pathname;
  return ALL_EDITORIAL_FAQ_PATHS.has(normalized);
}

export function partsToPlainText(parts: GuideEditorialPart[]): string {
  return parts
    .map((part) => (typeof part === "string" ? part : part.text))
    .join("");
}

export function buildGuideFaqJsonLd(
  content: GuideEditorialContent,
): GuideFaqJsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: content.faq.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: partsToPlainText(item.answer),
      },
    })),
  };
}

export type { GuideEditorialContent, GuideEditorialLink, GuideEditorialPart };