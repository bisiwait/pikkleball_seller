import {
  buildFaqJsonLd,
  buildWebSiteJsonLd,
  getJpSiteOrigin,
} from "@/lib/seo/site-jsonld";

export function SiteJsonLdScripts() {
  const origin = getJpSiteOrigin();
  const blocks = [buildWebSiteJsonLd(origin), buildFaqJsonLd(origin)];

  return (
    <>
      {blocks.map((data, index) => (
        <script
          key={index}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
        />
      ))}
    </>
  );
}
