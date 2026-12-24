import { shouldOmitSiteWideFaqJsonLd } from "@/lib/seo/jp-guide-editorial";
import {
  buildFaqJsonLd,
  buildWebSiteJsonLd,
  getJpSiteOrigin,
} from "@/lib/seo/site-jsonld";
import { headers } from "next/headers";

export async function SiteJsonLdScripts() {
  const origin = getJpSiteOrigin();
  const headerList = await headers();
  const pathname = headerList.get("x-pathname") ?? "";

  const blocks: object[] = [buildWebSiteJsonLd(origin)];
  if (!shouldOmitSiteWideFaqJsonLd(pathname)) {
    blocks.push(buildFaqJsonLd(origin));
  }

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