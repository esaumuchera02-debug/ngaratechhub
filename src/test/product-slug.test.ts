import { describe, expect, it } from "vitest";
import { productSlug } from "@/lib/product-slug";

describe("canonical product URLs", () => {
  it("builds the same readable slug used by product pages and both sitemaps", () => {
    expect(productSlug({
      id: "123e4567-e89b-42d3-a456-426614174001",
      name: "USB-C Fast Charger & Cable",
    })).toBe("usb-c-fast-charger-cable-123e4567");
  });

  it("keeps distinct products with the same name on distinct canonical URLs", () => {
    const name = "Wireless Earbuds";
    expect(productSlug({ id: "123e4567-e89b-42d3-a456-426614174001", name }))
      .not.toBe(productSlug({ id: "223e4567-e89b-42d3-a456-426614174002", name }));
  });
});
