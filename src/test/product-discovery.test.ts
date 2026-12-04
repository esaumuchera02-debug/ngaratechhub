import { describe, expect, it } from "vitest";
import { connectorLabels, relatedProducts, homepageProducts } from "@/lib/product-discovery";
import { BUSINESS } from "@/lib/business";
import type { Product } from "@/lib/products";

const product = (id: string, category: string, in_stock = true): Product => ({ id, name: id, category, in_stock, active: true, description: null, image_url: null, price: 100 });
describe("catalogue suggestions", () => {
  it("features four actual stocked products across available categories", () => {
    const items = [product("case1", "Phone Cases"), product("case2", "Phone Cases"), product("sold-out", "Cables", false), { ...product("inactive", "Chargers"), active: false }, product("charger", "Chargers"), product("cable", "Cables"), product("earbuds", "Earbuds & Earphones"), product("case3", "Phone Cases")];
    expect(homepageProducts(items).map((p) => p.id)).toEqual(["case1", "charger", "cable", "earbuds"]);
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