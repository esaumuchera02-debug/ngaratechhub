import { describe, expect, it } from "vitest";
import { connectorLabels, relatedProducts, homepageProducts, productMatchesSearch, availablePhoneModels } from "@/lib/product-discovery";
import { BUSINESS } from "@/lib/business";
import { parseRecentlyViewedProductIds, rememberRecentlyViewedProduct } from "@/lib/recently-viewed";
import type { Product } from "@/lib/products";

const product = (id: string, category: string, in_stock = true): Product => ({ id, name: id, category, in_stock, active: true, description: null, image_url: null, price: 100 });
describe("catalogue suggestions", () => {
  it("features four actual stocked products across available categories", () => {
    const items = [product("case1", "Phone Cases"), product("case2", "Phone Cases"), product("sold-out", "Cables", false), { ...product("inactive", "Chargers"), active: false }, product("charger", "Chargers"), product("cable", "Cables"), product("earbuds", "Earbuds & Earphones"), product("case3", "Phone Cases")];
    expect(homepageProducts(items).map((p) => p.id)).toEqual(["case1", "charger", "cable", "earbuds"]);
  });
  it("searches exact phone models and available colours as well as product names", () => {
    const caseProduct: Product = { ...product("case", "Phone Cases"), name: "Clear Phone Case", compatible_models: ["iPhone 16 Pro"], available_colours: ["Hot Pink"] };
    expect(productMatchesSearch(caseProduct, "iPhone 16 Pro")).toBe(true);
    expect(productMatchesSearch(caseProduct, "hot pink")).toBe(true);
    expect(productMatchesSearch(caseProduct, "case iPhone 16 Pro")).toBe(true);
    expect(productMatchesSearch(caseProduct, "iPhone-16 Pro case")).toBe(true);
    expect(productMatchesSearch(caseProduct, "Galaxy S24")).toBe(false);
  });
  it("lists only exact phone models present in active catalogue products", () => {
    const items: Product[] = [
      { ...product("one", "Phone Cases"), compatible_models: ["iPhone 16", "Samsung A15"] },
      { ...product("hidden", "Phone Cases"), active: false, compatible_models: ["Pixel 9"] },
    ];
    expect(availablePhoneModels(items)).toEqual(["iPhone 16", "Samsung A15"]);
  });
  it("labels only explicitly named connectors", () => {
    expect(connectorLabels({ name: "Type-C cable", description: null })).toEqual(["USB-C"]);
    expect(connectorLabels({ name: "Phone charger", description: null })).toEqual([]);
  });
  it("suggests actual stocked cables for chargers without claiming compatibility", () => {
    const charger = product("charger", "Chargers");
    expect(relatedProducts(charger, [charger, product("cable", "Cables"), product("sold-out", "Cables", false), product("case", "Phone Cases")]).map((p) => p.id)).toEqual(["cable"]);
  });
});
it("uses the owner's M-PESA Buy Goods Till 3393370", () => expect(BUSINESS.mpesaTill).toBe("3393370"));
describe("recently viewed product history", () => {
  it("safely parses, de-duplicates and bounds stored product IDs", () => {
    expect(parseRecentlyViewedProductIds(JSON.stringify(["a", "b", "a", "", "c"]))).toEqual(["a", "b", "c"]);
    expect(parseRecentlyViewedProductIds("not-json")).toEqual([]);
    expect(parseRecentlyViewedProductIds(JSON.stringify({ product: "a" }))).toEqual([]);
  });
  it("moves the latest product to the front without duplicates", () => {
    expect(rememberRecentlyViewedProduct(["a", "b", "c"], "b")).toEqual(["b", "a", "c"]);
  });
});
