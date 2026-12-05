import type { Product } from "@/lib/products";

export const SHOP_CATEGORIES = [
  "Chargers",
  "Cables",
  "Earbuds & Earphones",
  "Screen Protectors",
  "Phone Cases",
  "Adapters & Hubs",
] as const;

export type ShopCategory = (typeof SHOP_CATEGORIES)[number];

export function cleanProductName(name: string) {
  return name
    .replace(/^\s*\d+[.)]\s*/, "")
    .replace(/^fashion\s+case\s*:\s*/i, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\s*[|–—]\s*(?:fast charging|durable|high quality|premium).*$/i, "")
    .replace(/\s+(?:with|featuring|supports?)\s+(?:fast charging|data transfer|quick charging|durable design|premium sound).*$/i, "")
    .replace(/\s*[,;]\s*(?:fast charging|data transfer|quick charge|durable design|premium sound).*$/i, "")
    .replace(/\s*[,;:]\s*$/, "");
}

function categoryFromText(text: string): ShopCategory | null {
  if (/earbud|earphone|headphone|headset|speaker/.test(text)) return "Earbuds & Earphones";
  if (/case|cover|back cover|magsafe case/.test(text)) return "Phone Cases";
  if (/screen protector|screen glass|glass protector|screen guard|tempered glass|privacy glass|hydrogel/.test(text)) return "Screen Protectors";
  if (/cable|charging cord|usb cord/.test(text)) return "Cables";
  if (/charger|charging brick|power adapter|power ?bank/.test(text)) return "Chargers";
  if (/adapter|hub|otg|audio jack|aux|converter|splitter/.test(text)) return "Adapters & Hubs";
  return null;
}

export function productCategory(p: Pick<Product, "name" | "description" | "category">): ShopCategory {
  const fromName = categoryFromText(p.name.toLowerCase());
  if (fromName) return fromName;
  const raw = p.category.toLowerCase();
  const knownCategory = SHOP_CATEGORIES.find((category) => category.toLowerCase() === raw);
  if (knownCategory) return knownCategory;
  return categoryFromText((p.description ?? "").toLowerCase()) ?? "Adapters & Hubs";
}

export function productBrand(p: Pick<Product, "name" | "description">) {
  const text = `${p.name} ${p.description ?? ""}`;
  const known = ["Oraimo", "Anker", "Baseus", "JBL", "Samsung", "Apple", "Tecno", "Infinix", "itel", "Xiaomi", "Redmi", "Oppo", "Vivo", "Huawei"];
  return known.find((brand) => new RegExp(`\\b${brand}\\b`, "i").test(text)) ?? "Other";
}

export function productCompatibility(p: Pick<Product, "name" | "description">) {
  const text = `${p.name} ${p.description ?? ""}`;
  const brands = ["iPhone", "Samsung", "Tecno", "Infinix", "itel", "Redmi", "Xiaomi", "Oppo", "Vivo", "Huawei"];
  return brands.filter((brand) => new RegExp(`\\b${brand}\\b`, "i").test(text)).slice(0, 3);
}

export function productBenefit(p: Pick<Product, "name" | "description">) {
  const first = p.description?.split(/[.!?\n]/).map((s) => s.trim()).find(Boolean);
  if (first && first.length <= 92) return first;
  if (first) return `${first.slice(0, 89).trimEnd()}…`;
  const text = `${p.name}`.toLowerCase();
  if (/charger/.test(text)) return "Reliable power for your everyday devices.";
  if (/cable/.test(text)) return "A practical everyday charging connection.";
  if (/earbud|earphone|headphone/.test(text)) return "Audio for calls, music and everyday listening.";
  if (/case|cover/.test(text)) return "Everyday protection for your phone.";
  if (/glass|screen/.test(text)) return "Helps protect your screen from scratches.";
  return "A useful everyday phone accessory.";
}

export function needsPhoneModel(p: Pick<Product, "name" | "category" | "description">) {
  return productCategory(p) === "Phone Cases" || productCategory(p) === "Screen Protectors";
}
