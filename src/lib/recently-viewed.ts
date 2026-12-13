export const RECENTLY_VIEWED_PRODUCTS_KEY = "nth-recently-viewed-products";
const MAX_RECENTLY_VIEWED_PRODUCTS = 8;

/** Safely read a bounded, de-duplicated list of product IDs from browser storage. */
export function parseRecentlyViewedProductIds(serialized: string | null): string[] {
  if (!serialized) return [];
  try {
    const value: unknown = JSON.parse(serialized);
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((id): id is string => typeof id === "string" && id.trim().length > 0))].slice(0, MAX_RECENTLY_VIEWED_PRODUCTS);
  } catch {
    return [];
  }
}

/** Put the latest product first while keeping history unique and bounded. */
export function rememberRecentlyViewedProduct(ids: string[], productId: string, limit = MAX_RECENTLY_VIEWED_PRODUCTS): string[] {
  if (!productId.trim() || limit < 1) return ids.slice(0, Math.max(0, limit));
  return [productId, ...ids.filter((id) => id !== productId)].slice(0, limit);
}
