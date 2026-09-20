/**
 * Shopify product filtering and spec parsing for paddle catalog import.
 */

export interface ShopifyVariant {
  id: number;
  title: string;
  price: string;
  available: boolean;
}

export interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  vendor: string;
  product_type: string;
  tags: string | string[];
  body_html: string;
  variants: ShopifyVariant[];
  images: { src: string }[];
}

export type PaddleShape = "hybrid" | "elongated" | "standard" | "widebody";

export interface ParsedPaddleSpecs {
  thickness_mm: number | null;
  shape: PaddleShape | null;
  face_material: string | null;
  raw_carbon: boolean;
  core: string;
}

export interface PaddleImportRow {
  slug: string;
  brand: string;
  model: string;
  imageUrl: string | null;
  specs: ParsedPaddleSpecs & Record<string, unknown>;
  rawPrice: number;
  inStock: boolean;
  productUrl: string;
  shopifyHandle: string;
  shopifyProductId: number;
  shopifyVariantId: number;
}

const MIN_PADDLE_PRICE = 50;

export type ShopifyPriceCurrency = "USD" | "JPY";

/** Parse a Shopify variant price in the store's currency. */
export function parseShopifyPrice(
  priceStr: string,
  currency: ShopifyPriceCurrency = "USD",
): number {
  const value = parseFloat(priceStr);
  if (!Number.isFinite(value) || value <= 0) return 0;

  if (currency === "JPY") {
    return Math.round(value);
  }

  if (priceStr.includes(".")) {
    return value;
  }

  // Some USD stores return integer cents (e.g. "34800" → $348).
  if (value >= 100) {
    return Math.round(value) / 100;
  }

  return value;
}

/** Some Shopify stores return integer cents (e.g. "34800" → $348). */
export function parseShopifyPriceInDollars(priceStr: string): number {
  return parseShopifyPrice(priceStr, "USD");
}

const EXCLUDE_TITLE_PATTERNS: RegExp[] = [
  /\bpickleball\s*balls?\b/i,
  /\bball\s*(pack|tube|set|bucket)\b/i,
  /\bgift\s*card\b/i,
  /\b(t[- ]?shirt|sport\s+shirt|shirt\b|tee\b|hoodie|shorts|jacket|sock|apparel|clothing|turtleneck|quarter-zip|long sleeve)\b/i,
  /\b(backpack|duffel|tote\s*bag|gear\s*bag|paddle\s*bag|pro\s*tour\s*bag)\b/i,
  /\b(grip\s*tape|overgrip|edge\s*guard\s*tape|weight\s*tape)\b/i,
  /\b(paddle\s*(cover|sleeve|cleaner|buffer|reset|weight|case))\b/i,
  /\b(protective\s*tape|paddle\s*protective)\b/i,
  /\b(ball\s*case|team\s*ball)\b/i,
  /\b(cleaning\s*block|optimization\s*kit)\b/i,
  /\b(sticker|keychain|key\s*chain|plushie|ornament|membership)\b/i,
  /\b(net|court\s*line|ball\s*machine)\b/i,
  /\b(shoe|sneaker)\b/i,
  /\b(package\s*protection|onward|demo\s*return)\b/i,
  /\b(bundle\s*only|accessory\s*kit)\b/i,
  /\b(bundle|starter kit)\b/i,
  /\bpickleball\s*(bag|pack|bundle)\b/i,
  /\btable\s*tennis\b/i,
  /\bping\s*pong\b/i,
];

const EXCLUDE_PRODUCT_TYPES = [
  "gift card",
  "giftcard",
  "apparel",
  "clothing",
  "accessories",
  "accessory",
  "equipment",
  "merchandise",
  "bag",
  "shirt",
  "shorts",
  "tee",
  "hoodie",
  "hat",
  "cap",
  "sock",
  "shoe",
];

const INCLUDE_TITLE_KEYWORDS = ["paddle", "carbon", "kevlar", "aramid", "fiberglass"];

const SHAPE_KEYWORDS: Record<PaddleShape, string[]> = {
  hybrid: ["hybrid"],
  elongated: ["elongated", "elongated shape"],
  standard: ["standard", "widebody standard"],
  widebody: ["widebody", "wide body", "wide-body"],
};

const FACE_MATERIAL_PATTERNS: { pattern: RegExp; material: string; rawCarbon: boolean }[] = [
  { pattern: /\braw\s+carbon\b/i, material: "raw_carbon", rawCarbon: true },
  { pattern: /\bt700\b/i, material: "toray_t700", rawCarbon: true },
  { pattern: /\bt700\s+raw\s+carbon\b/i, material: "toray_t700", rawCarbon: true },
  { pattern: /\bkevlar\b/i, material: "kevlar", rawCarbon: false },
  { pattern: /\baramid\b/i, material: "aramid", rawCarbon: false },
  { pattern: /\bfiberglass\b/i, material: "fiberglass", rawCarbon: false },
  { pattern: /\bcarbon\s+fiber\b/i, material: "carbon_fiber", rawCarbon: true },
  { pattern: /\bcarbon\b/i, material: "carbon_fiber", rawCarbon: true },
];

function normalizeSlugPart(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function productTags(product: ShopifyProduct): string {
  if (Array.isArray(product.tags)) {
    return product.tags.join(", ");
  }
  return product.tags ?? "";
}

function productSearchText(product: ShopifyProduct): string {
  return [
    product.title,
    product.handle,
    product.product_type,
    productTags(product),
    stripHtml(product.body_html),
    ...product.variants.map((v) => v.title),
  ]
    .join(" ")
    .toLowerCase();
}

function primaryProductText(product: ShopifyProduct): string {
  return [product.title, product.handle, product.product_type].join(" ").toLowerCase();
}

function minVariantPriceDollars(product: ShopifyProduct): number {
  const prices = product.variants
    .map((v) => parseShopifyPriceInDollars(v.price))
    .filter((p) => p > 0);
  return prices.length > 0 ? Math.min(...prices) : 0;
}

function isExplicitPaddleListing(product: ShopifyProduct): boolean {
  const type = product.product_type.toLowerCase().trim();
  if (type.includes("paddle")) return true;
  return /\bpickleball\s*paddle\b/i.test(product.title);
}

/** Demo / try-before-buy units sold separately from retail paddles. */
export function isDemoProduct(product: ShopifyProduct): boolean {
  return (
    /\bdemo\b/i.test(product.title) ||
    /\bdemo\b/i.test(product.handle) ||
    /\bdemo\b/i.test(productTags(product))
  );
}

export function isExcludedAccessory(product: ShopifyProduct): boolean {
  const type = product.product_type.toLowerCase().trim();
  const primary = primaryProductText(product);
  const minPrice = minVariantPriceDollars(product);

  if (isDemoProduct(product)) {
    return true;
  }

  if (EXCLUDE_PRODUCT_TYPES.some((t) => type.includes(t))) {
    return true;
  }

  if (/\bgift\s*card\b/i.test(primary) || type.includes("gift")) {
    return true;
  }

  if (isExplicitPaddleListing(product)) {
    return minPrice > 0 && minPrice < MIN_PADDLE_PRICE;
  }

  if (minPrice > 0 && minPrice < MIN_PADDLE_PRICE) {
    return true;
  }

  return EXCLUDE_TITLE_PATTERNS.some((pattern) => pattern.test(primary));
}

function paddleCandidateText(product: ShopifyProduct): string {
  return [product.title, product.handle, product.product_type, productTags(product)]
    .join(" ")
    .toLowerCase();
}

const HONOLULU_MODEL_CODE = /\bJ\d+[A-Z0-9+]{1,6}\b/i;
const HONOLULU_SWORD_SHIELD = /\bsword\s*&\s*shield\b/i;
const HONOLULU_PADDLE_TYPE =
  /thermo(compression|formed)|carbon fiber paddle|endurance surface|perimeter balanced|proprietary raw composite/i;

function isHonoluluStylePaddle(product: ShopifyProduct): boolean {
  const primary = primaryProductText(product);
  const type = product.product_type.toLowerCase();

  if (/\bbundle\b/i.test(primary) || /\bstarter kit\b/i.test(primary)) {
    return false;
  }

  if (HONOLULU_SWORD_SHIELD.test(product.title)) {
    return true;
  }

  if (
    HONOLULU_MODEL_CODE.test(product.title) &&
    minVariantPriceDollars(product) >= MIN_PADDLE_PRICE
  ) {
    return true;
  }

  return (
    HONOLULU_PADDLE_TYPE.test(type) &&
    minVariantPriceDollars(product) >= MIN_PADDLE_PRICE
  );
}

export function isPaddleProduct(product: ShopifyProduct): boolean {
  if (isExcludedAccessory(product)) {
    return false;
  }

  const primary = paddleCandidateText(product);
  const type = product.product_type.toLowerCase();

  if (/\btable\s*tennis\b/i.test(primary) || /\bping\s*pong\b/i.test(primary)) {
    return false;
  }

  if (type.includes("paddle")) {
    return true;
  }

  if (
    /\bpickleball\s*paddle\b/i.test(product.title) ||
    /\bpaddle\b/i.test(product.title)
  ) {
    return true;
  }

  if (isHonoluluStylePaddle(product)) {
    return true;
  }

  return INCLUDE_TITLE_KEYWORDS.some((keyword) => {
    if (!primary.includes(keyword)) return false;
    if (/\btable\s*tennis\b/i.test(primary) || /\bping\s*pong\b/i.test(primary)) {
      return false;
    }
    if (keyword === "carbon" && /\b(carbon fiber tee|carbon shirt)\b/i.test(primary)) {
      return false;
    }
    return true;
  });
}

export function extractThicknessMm(text: string): number | null {
  const match = text.match(/(\d+(?:\.\d+)?)\s*mm\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

export function extractShape(text: string): PaddleShape | null {
  const lower = text.toLowerCase();
  for (const [shape, keywords] of Object.entries(SHAPE_KEYWORDS) as [
    PaddleShape,
    string[],
  ][]) {
    if (keywords.some((kw) => lower.includes(kw))) {
      return shape;
    }
  }
  return null;
}

export function extractFaceMaterial(text: string): {
  face_material: string | null;
  raw_carbon: boolean;
} {
  for (const { pattern, material, rawCarbon } of FACE_MATERIAL_PATTERNS) {
    if (pattern.test(text)) {
      return { face_material: material, raw_carbon: rawCarbon };
    }
  }
  return { face_material: null, raw_carbon: false };
}

export function parseSpecsFromText(text: string): ParsedPaddleSpecs {
  const { face_material, raw_carbon } = extractFaceMaterial(text);
  return {
    thickness_mm: extractThicknessMm(text),
    shape: extractShape(text),
    face_material,
    raw_carbon,
    core: "polymer_honeycomb",
  };
}

function cleanModelTitle(title: string, brandName: string): string {
  let model = title.trim();
  const brandPattern = new RegExp(`^${brandName}\\s*[-–—]?\\s*`, "i");
  model = model.replace(brandPattern, "");
  model = model.replace(/\s*pickleball\s*paddle\s*$/i, "");
  model = model.replace(/\s+/g, " ").trim();
  return model || title.trim();
}

function formatShapeLabel(shape: PaddleShape): string {
  if (shape === "widebody") return "Widebody";
  return shape.charAt(0).toUpperCase() + shape.slice(1);
}

function appendShapeToModel(model: string, shape: PaddleShape | null): string {
  if (shape == null || extractShape(model) != null) return model;

  const thicknessMatch = model.match(/\d+(?:\.\d+)?mm/i);
  const label = formatShapeLabel(shape);
  if (thicknessMatch) {
    return model.replace(thicknessMatch[0], `${label} ${thicknessMatch[0]}`);
  }
  return `${model} ${label}`;
}

function appendThicknessToModel(model: string, thickness: number | null): string {
  if (thickness == null) return model;
  if (extractThicknessMm(model) != null) return model;
  return `${model} ${thickness}mm`;
}

export function buildSlug(
  brandName: string,
  model: string,
  thickness: number | null,
  handle: string,
): string {
  const brandPart = normalizeSlugPart(brandName);
  const modelPart = normalizeSlugPart(model.replace(/\d+(?:\.\d+)?mm/gi, ""));
  const thicknessPart =
    thickness != null ? `${String(thickness).replace(".", "-")}mm` : null;

  const parts = [brandPart, modelPart || normalizeSlugPart(handle)];
  if (thicknessPart && !modelPart.includes(thicknessPart.replace("mm", ""))) {
    parts.push(thicknessPart);
  }

  return parts.filter(Boolean).join("-").replace(/-+/g, "-");
}

function variantThicknessKey(
  variant: ShopifyVariant,
  product: ShopifyProduct,
): string {
  const fromVariant = extractThicknessMm(variant.title);
  if (fromVariant != null) return String(fromVariant);

  const fromProduct = extractThicknessMm(product.title);
  if (fromProduct != null) return String(fromProduct);

  if (/default\s*title/i.test(variant.title)) return "default";
  return "default";
}

function detectVariantShape(variant: ShopifyVariant): PaddleShape | null {
  return extractShape(variant.title);
}

function productHasMultipleShapes(product: ShopifyProduct): boolean {
  const shapes = new Set<PaddleShape>();
  for (const variant of product.variants) {
    const shape = detectVariantShape(variant);
    if (shape) shapes.add(shape);
  }
  return shapes.size > 1;
}

function parseGroupKey(groupKey: string): {
  thicknessPart: string;
  shape: PaddleShape | null;
} {
  const pipe = groupKey.indexOf("|");
  if (pipe === -1) {
    return { thicknessPart: groupKey, shape: null };
  }
  return {
    thicknessPart: groupKey.slice(0, pipe),
    shape: groupKey.slice(pipe + 1) as PaddleShape,
  };
}

function groupVariantsByThickness(
  product: ShopifyProduct,
): Map<string, ShopifyVariant[]> {
  const splitByShape = productHasMultipleShapes(product);
  const groups = new Map<string, ShopifyVariant[]>();

  for (const variant of product.variants) {
    const price = parseShopifyPriceInDollars(variant.price);
    if (price < MIN_PADDLE_PRICE) continue;

    const thicknessKey = variantThicknessKey(variant, product);
    const shape = detectVariantShape(variant);
    const key = splitByShape && shape ? `${thicknessKey}|${shape}` : thicknessKey;
    const list = groups.get(key) ?? [];
    list.push(variant);
    groups.set(key, list);
  }

  return groups;
}

function selectBestVariant(variants: ShopifyVariant[]): ShopifyVariant | null {
  if (variants.length === 0) return null;
  const inStock = variants.filter((v) => v.available);
  const pool = inStock.length > 0 ? inStock : variants;
  return pool.reduce((best, variant) =>
    parseShopifyPriceInDollars(variant.price) <
    parseShopifyPriceInDollars(best.price)
      ? variant
      : best,
  );
}

function resolveThicknessForGroup(
  thicknessPart: string,
  product: ShopifyProduct,
  variant: ShopifyVariant,
): number | null {
  if (thicknessPart !== "default") {
    const parsed = Number(thicknessPart);
    if (Number.isFinite(parsed)) return parsed;
  }

  const combined = productSearchText(product);
  return (
    extractThicknessMm(variant.title) ??
    extractThicknessMm(product.title) ??
    extractThicknessMm(combined)
  );
}

export function expandProductToImportRows(
  product: ShopifyProduct,
  brandName: string,
  shopifyBaseUrl: string,
): PaddleImportRow[] {
  const baseText = productSearchText(product);
  const baseSpecs = parseSpecsFromText(baseText);
  const productDescription = stripHtml(product.body_html).slice(0, 500) || undefined;
  const imageUrl = product.images[0]?.src ?? null;
  const productUrlBase = `${shopifyBaseUrl.replace(/\/$/, "")}/products/${product.handle}`;
  const groups = groupVariantsByThickness(product);

  if (groups.size === 0) {
    return [];
  }

  const rows: PaddleImportRow[] = [];

  for (const [groupKey, variants] of groups) {
    const variant = selectBestVariant(variants);
    if (!variant) continue;

    const { thicknessPart, shape: groupShape } = parseGroupKey(groupKey);
    const thickness = resolveThicknessForGroup(thicknessPart, product, variant);
    const variantText = `${baseText} ${variant.title}`;
    const specs = {
      ...baseSpecs,
      ...parseSpecsFromText(variantText),
      ...(productDescription ? { product_description: productDescription } : {}),
    };
    if (thickness != null) {
      specs.thickness_mm = thickness;
    }
    if (groupShape != null) {
      specs.shape = groupShape;
    }

    const baseModel = cleanModelTitle(product.title, brandName);
    const modelWithShape = appendShapeToModel(baseModel, groupShape);
    const model = appendThicknessToModel(modelWithShape, specs.thickness_mm);
    const slug = buildSlug(brandName, model, specs.thickness_mm, product.handle);

    rows.push({
      slug,
      brand: brandName,
      model,
      imageUrl,
      specs,
      rawPrice: parseShopifyPriceInDollars(variant.price),
      inStock: variants.some((v) => v.available),
      productUrl: productUrlBase,
      shopifyHandle: product.handle,
      shopifyProductId: product.id,
      shopifyVariantId: variant.id,
    });
  }

  return rows;
}

export function calculateEffectivePrice(
  rawPrice: number,
  discountRate: number,
): number {
  const rate = Math.min(Math.max(discountRate, 0), 1);
  return Math.round(rawPrice * (1 - rate) * 100) / 100;
}
