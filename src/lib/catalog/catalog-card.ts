import type { CatalogGearIndexEntry } from "@/lib/catalog/catalog-index";
import type { LowestOffer } from "@/types/gear";

export interface CatalogCardDTO {
  id: string;
  slug: string;
  brand: string;
  model: string;
  imageUrl: string | null;
  thicknessMm: number | null;
  shape: string | null;
  rawCarbon: boolean | null;
  weightAvgOz: number | null;
  profileTags: string[];
  offer: LowestOffer | null;
}

export function toCatalogCardDTO(entry: CatalogGearIndexEntry): CatalogCardDTO {
  const { gear, offer, profileTags } = entry;
  const thickness = gear.specs?.thickness_mm;

  return {
    id: gear.id,
    slug: gear.slug,
    brand: gear.brand,
    model: gear.model,
    imageUrl: gear.image_url,
    thicknessMm: typeof thickness === "number" ? thickness : null,
    shape: gear.specs?.shape != null ? String(gear.specs.shape) : null,
    rawCarbon: gear.specs?.raw_carbon === true ? true : null,
    weightAvgOz:
      typeof gear.specs?.weight_avg_oz === "number"
        ? gear.specs.weight_avg_oz
        : null,
    profileTags,
    offer,
  };
}
