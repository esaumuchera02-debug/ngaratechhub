export type SluggableProduct = {
  id: string;
  name: string;
};

/** Creates a readable, stable product URL without requiring a database migration. */
export function productSlug(product: SluggableProduct): string {
  const nameSlug = product.name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72)
    .replace(/-+$/g, "") || "product";

  return `${nameSlug}-${product.id.slice(0, 8).toLowerCase()}`;
}
