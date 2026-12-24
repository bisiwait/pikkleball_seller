import Link from "next/link";
import {
  buildGuideFaqJsonLd,
  type GuideEditorialContent,
  type GuideEditorialPart,
} from "@/lib/seo/jp-guide-editorial";

function EditorialParagraph({ parts }: { parts: GuideEditorialPart[] }) {
  return (
    <p className="mt-3 leading-relaxed text-zinc-700">
      {parts.map((part, index) => {
        if (typeof part === "string") {
          return <span key={index}>{part}</span>;
        }
        return (
          <Link
            key={index}
            href={part.href}
            className="font-medium text-emerald-800 hover:underline"
          >
            {part.text}
          </Link>
        );
      })}
    </p>
  );
}

interface GuideEditorialSectionsProps {
  content: GuideEditorialContent;
}

export function GuideEditorialSections({ content }: GuideEditorialSectionsProps) {
  const faqJsonLd = buildGuideFaqJsonLd(content);

  return (
    <div className="mt-10 border-t border-zinc-200 pt-8" aria-label="選び方ガイド">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {content.sections.map((section) => (
        <section key={section.h2} className="mt-8 first:mt-0">
          <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
            {section.h2}
          </h2>
          {section.paragraphs.map((parts, index) => (
            <EditorialParagraph key={index} parts={parts} />
          ))}
        </section>
      ))}

      <section className="mt-8">
        <h2 className="text-xl font-semibold tracking-tight text-zinc-900">
          {content.faq.h2}
        </h2>
        <dl className="mt-3 space-y-5">
          {content.faq.items.map((item) => (
            <div key={item.question}>
              <dt className="font-semibold text-zinc-900">{item.question}</dt>
              <dd className="mt-1 leading-relaxed text-zinc-700">
                <EditorialParagraph parts={item.answer} />
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}