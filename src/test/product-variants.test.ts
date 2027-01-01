import { describe, expect, it } from "vitest";
import { getAvailableProductColours } from "@/lib/product-variants";

describe("getAvailableProductColours", () => {
  it("uses the selected model's colours instead of the product-wide fallback", () => {
    expect(getAvailableProductColours(["Black", "Blue"], { "iPhone 15": ["Pink", "Blue"], "iPhone 16": ["Black"] }, "iPhone 15")).toEqual(["Pink", "Blue"]);
  });
  it("does not accept global colours when model-specific options exist but the model has none", () => {
    expect(getAvailableProductColours(["Black"], { "iPhone 15": ["Pink"] }, "Unknown model")).toEqual([]);
  });
  it("uses product-wide colours only when no model-specific map is configured", () => {
    expect(getAvailableProductColours(["Black", "Blue"], {}, "iPhone 15")).toEqual(["Black", "Blue"]);
  });
});
