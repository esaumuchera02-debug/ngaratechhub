import { describe, expect, it } from "vitest";
import { getFreeDeliveryEligibleSubtotal } from "@/components/site/FreeDeliveryProgress";
import type { CartItem } from "@/lib/cart";

const line = (overrides: Partial<CartItem>): CartItem => ({
  id: "item-1",
  name: "Test item",
  price: 1000,
  qty: 1,
  ...overrides,
});

describe("free Nairobi delivery eligible subtotal", () => {
  it("counts fixed-price phone accessories and printing jobs", () => {
    expect(getFreeDeliveryEligibleSubtotal([
      line({ id: "accessory-1", productId: "accessory-1", price: 1200 }),
      line({
        id: "svc-stickers",
        price: 5000,
        printOrder: {
          serviceKey: "Stickers & Product Labels",
          state: { selected: {}, quantity: 1 },
        },
      }),
    ])).toBe(6200);
  });

  it("excludes items waiting for a custom quote", () => {
    expect(getFreeDeliveryEligibleSubtotal([
      line({ id: "svc-quote", price: null, pending: ["Price to confirm"] }),
      line({ id: "svc-pending", price: 3000, pending: ["Artwork fee to confirm"] }),
      line({ id: "accessory-1", price: 2000 }),
    ])).toBe(2000);
  });

  it("returns zero for an empty cart", () => {
    expect(getFreeDeliveryEligibleSubtotal([])).toBe(0);
  });
});
