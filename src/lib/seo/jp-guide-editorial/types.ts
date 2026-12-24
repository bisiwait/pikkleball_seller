/** Inline site link within guide editorial copy (verbatim text preserved in parts). */
export type GuideEditorialLink = {
  type: "link";
  href: string;
  text: string;
};

export type GuideEditorialPart = string | GuideEditorialLink;

export interface GuideEditorialSection {
  h2: string;
  paragraphs: GuideEditorialPart[][];
}

export interface GuideEditorialFaqItem {
  question: string;
  answer: GuideEditorialPart[];
}

export interface GuideEditorialContent {
  sections: GuideEditorialSection[];
  faq: {
    h2: string;
    items: GuideEditorialFaqItem[];
  };
}

export interface GuideFaqJsonLd {
  "@context": "https://schema.org";
  "@type": "FAQPage";
  mainEntity: Array<{
    "@type": "Question";
    name: string;
    acceptedAnswer: { "@type": "Answer"; text: string };
  }>;
}