import type { LowestOffer } from "@/types/gear";

interface ProductJsonLdInput {
  brand: string;
  model: string;
  slug: string;
  imageUrl: string | null;
  pageUrl: string;
  offer: LowestOffer | null;
  /** Absolute URL to `/api/redirect/{priceId}` for the lowest offer. */
  offerRedirectUrl?: string | null;
  /** Japanese query name. English brand + model stays as alternateName. */
  name?: string;
}

export function buildProductJsonLd(input: ProductJsonLdInput): object {
  const englishName = `${input.brand} ${input.model}`;
  const name = input.name ?? englishName;

  const offers =
    input.offer != null
      ? {
          "@type": "Offer",
          price: input.offer.effectivePrice,
          priceCurrency: input.offer.currency,
          availability: "https://schema.org/InStock",
          url: input.offerRedirectUrl ?? input.pageUrl,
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
    alternateName: name === englishName ? undefined : englishName,
    brand: {
      "@type": "Brand",
      name: input.brand,
    },
    image: input.imageUrl ?? undefined,
    url: input.pageUrl,
    offers,
  };
}
