import type { LowestOffer } from "@/types/gear";

interface ProductJsonLdInput {
  brand: string;
  model: string;
  slug: string;
  imageUrl: string | null;
  pageUrl: string;
  offer: LowestOffer | null;
}

export function buildProductJsonLd(input: ProductJsonLdInput): object {
  const name = `${input.brand} ${input.model}`;

  const offers =
    input.offer != null
      ? {
          "@type": "Offer",
          price: input.offer.effectivePrice,
          priceCurrency: input.offer.currency,
          availability: "https://schema.org/InStock",
          url: `${input.pageUrl.replace(/\/$/, "")}/api/redirect/${input.offer.priceId}`,
          seller: {
            "@type": "Organization",
            name: input.offer.retailerName,
          },
        }
      : undefined;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name,
    brand: {
      "@type": "Brand",
      name: input.brand,
    },
    image: input.imageUrl ?? undefined,
    url: input.pageUrl,
    offers,
  };
}
