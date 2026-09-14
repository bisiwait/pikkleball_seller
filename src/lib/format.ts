export function formatPrice(amount: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
  }).format(amount);
}

export function formatShape(shape: string) {
  return shape
    .split(/[\s_-]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function appendAffiliateParams(
  productUrl: string,
  template: string | null,
): string {
  if (!template) return productUrl;

  const param = template.startsWith("?") ? template.slice(1) : template;
  const separator = productUrl.includes("?") ? "&" : "?";
  return `${productUrl}${separator}${param}`;
}
