import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { productsQuery } from "@/lib/products";
import { getPublicProducts } from "@/lib/product-images.functions";

vi.mock("@/lib/product-images.functions", () => ({ getPublicProducts: vi.fn() }));

describe("Shop catalogue loading", () => {
  it("keeps unavailable products as a failure, not a successful empty catalogue", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    vi.mocked(getPublicProducts).mockRejectedValueOnce(new Error("Products are temporarily unavailable."));
    await expect(client.ensureQueryData(productsQuery)).rejects.toThrow("Products are temporarily unavailable.");
    expect(client.getQueryData(productsQuery.queryKey)).toBeUndefined();
    expect(client.getQueryState(productsQuery.queryKey)?.status).toBe("error");
    client.clear();
  });

  it("retries a failed catalogue read and loads saved products after recovery", async () => {
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const products = [{ id: "saved-product", name: "Charger", description: null, category: "Chargers", price: 500, image_url: null, in_stock: true, active: true, compatible_models: null, available_colours: null, model_colours: null, colour_images: {}, variant_images: {} }];
    vi.mocked(getPublicProducts).mockRejectedValueOnce(new Error("Products are temporarily unavailable.")).mockResolvedValueOnce(products);
    await expect(client.ensureQueryData(productsQuery)).rejects.toThrow();
    await expect(client.ensureQueryData(productsQuery)).resolves.toEqual(products);
    expect(client.getQueryState(productsQuery.queryKey)?.status).toBe("success");
    client.clear();
  });

  it("allows an empty catalogue only after a successful request", async () => {
    const client = new QueryClient();
    vi.mocked(getPublicProducts).mockResolvedValueOnce([]);
    await expect(client.ensureQueryData(productsQuery)).resolves.toEqual([]);
    expect(client.getQueryState(productsQuery.queryKey)?.status).toBe("success");
    client.clear();
  });
});