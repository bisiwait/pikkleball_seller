import { hasShareableJpPrice } from "@/lib/catalog/deals";
import type { CatalogGearIndexEntry } from "@/lib/catalog/catalog-index";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import type { DiagnosisCandidate } from "@/lib/diagnosis/types";

export function buildDiagnosisCandidates(
  entries: CatalogGearIndexEntry[],
): DiagnosisCandidate[] {
  const out: DiagnosisCandidate[] = [];

  for (const entry of entries) {
    const { gear, offer, traits } = entry;
    if (!offer || !hasShareableJpPrice(offer)) continue;

    const weight =
      typeof gear.specs?.weight_avg_oz === "number"
        ? gear.specs.weight_avg_oz
        : null;
    const thickness =
      typeof gear.specs?.thickness_mm === "number"
        ? gear.specs.thickness_mm
        : null;
    const shape =
      gear.specs?.shape != null ? String(gear.specs.shape) : null;

    out.push({
      slug: gear.slug,
      brand: gear.brand,
      model: gear.model,
      displayName: japanFacingName(gear.brand, gear.model),
      imageUrl: gear.image_url,
      playStyle: traits.playStyle,
      shape,
      weightOz: weight,
      thicknessMm: thickness,
      effectivePrice: offer.effectivePrice,
      offer,
    });
  }

  return out;
}