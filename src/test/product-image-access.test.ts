import { describe, expect, it } from "vitest";
import { productImageRequestUrl, productImageStoragePath } from "@/lib/product-image-path";

describe("product image access", () => {
  it("uses access-checked image requests instead of reusable storage tokens", () => {
    expect(productImageRequestUrl("variants/phone-black.jpg")).toBe("/api/public/product-image?path=variants%2Fphone-black.jpg");
  });

  it("replaces retained signed catalogue links with a fresh access check", () => {
    const oldLink = "https://example.com/storage/v1/object/sign/product-images/phone.jpg?token=retained";
    expect(productImageStoragePath(oldLink)).toBe("phone.jpg");
    expect(productImageRequestUrl(oldLink)).toBe("/api/public/product-image?path=phone.jpg");
  });

  it("preserves externally hosted catalogue images", () => {
    expect(productImageRequestUrl("https://images.example.com/phone.jpg")).toBe("https://images.example.com/phone.jpg");
    expect(productImageRequestUrl(null)).toBeNull();
  });
});
