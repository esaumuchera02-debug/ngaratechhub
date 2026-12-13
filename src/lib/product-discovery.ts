import type { Product } from "./products";
import { productBrand, productCategory } from "./shop-catalogue";

/** Search across customer-facing product details, including model and colour variants. */
export function productMatchesSearch(p: Product, query: string): boolean {
  const term = query.trim().toLocaleLowerCase();
  if (!term) return true;
  const searchable = [p.name, p.description ?? "", p.category, productCategory(p), productBrand(p), ...(p.compatible_models ?? []), ...Object.keys(p.model_colours ?? {}), ...(p.available_colours ?? [])].join(" ").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ");
  const terms = term.replace(/[^a-z0-9]+/g, " ").split(/\\s+/).filter(Boolean);
  return terms.every((word) => searchable.includes(word));
}

/** Return only exact phone models configured on active catalogue products. */
export function availablePhoneModels(products: Product[]): string[] {
  return [...new Set(products.filter((p) => p.active).flatMap((p) => [...(p.compatible_models ?? []), ...Object.keys(p.model_colours ?? {})]).map((model) => model.trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b));
}


/** Prefer a mix of available categories, filling remaining places with real stock. */
export function homepageProducts(products: Product[]): Product[] {
  const available = products.filter((p) => p.active && p.in_stock);
  const categories = new Set<string>();
  const mixed = available.filter((p) => {
    const category = productCategory(p);
    if (categories.has(category)) return false;
    categories.add(category);
    return true;
  });
  const ids = new Set(mixed.map((p) => p.id));
  return [...mixed, ...available.filter((p) => !ids.has(p.id))].slice(0, 4);
}

/** Connector labels repeat explicit catalogue wording; they do not promise phone compatibility. */
export function connectorLabels(p: Pick<Product, "name" | "description">): string[] {
  const text = `${p.name} ${p.description ?? ""}`;
  return [
    { pattern: /\b(?:USB[ -]?C|Type[ -]?C)\b/i, label: "USB-C" },
    { pattern: /\bLightning\b/i, label: "Lightning" },
    { pattern: /\bMicro[ -]?USB\b/i, label: "Micro-USB" },
    { pattern: /\bMagSafe\b/i, label: "MagSafe" },
  ].filter((entry) => entry.pattern.test(text)).map((entry) => entry.label);
}

/** Suggestions use actual available catalogue items, not invented purchase history or compatibility. */
export function relatedProducts(p: Product, products: Product[]): Product[] {
  const current = productCategory(p);
  const pairs: Record<string, string[]> = {
    Chargers: ["Cables"], Cables: ["Chargers"],
    "Phone Cases": ["Screen Protectors"], "Screen Protectors": ["Phone Cases"],
    "Adapters & Hubs": ["Chargers", "Cables"],
  };
  const categories = pairs[current] ?? [current];
  return products.filter((item) => item.id !== p.id && item.active && item.in_stock && categories.includes(productCategory(item))).slice(0, 3);
}
