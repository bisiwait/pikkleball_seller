import { JP_GUIDE_EDITORIAL_BEGINNER } from "@/lib/seo/jp-guide-editorial/beginner";
import { JP_GUIDE_EDITORIAL_OSUSUME } from "@/lib/seo/jp-guide-editorial/osusume";
import type { GuideEditorialContent, GuideFaqJsonLd } from "@/lib/seo/jp-guide-editorial/types";
import type { GuideEditorialLink, GuideEditorialPart } from "@/lib/seo/jp-guide-editorial/types";

const BY_SLUG: Record<string, GuideEditorialContent> = {
  osusume: JP_GUIDE_EDITORIAL_OSUSUME,
  beginner: JP_GUIDE_EDITORIAL_BEGINNER,
};

export function getGuideEditorial(slug: string): GuideEditorialContent | null {
  return BY_SLUG[slug] ?? null;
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