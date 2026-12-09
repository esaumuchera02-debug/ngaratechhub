import { queryOptions } from "@tanstack/react-query";
import { getPublicProducts } from "@/lib/product-images.functions";

export { productSlug } from "./product-slug";

export type Product = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number | null;
  image_url: string | null;
  in_stock: boolean;
  active: boolean;
  compatible_models?: string[];
  available_colours?: string[];
  /** Available colour names configured independently for each phone model. */
  model_colours?: Record<string, string[]>;
  colour_images?: Record<string, string>;
  /** Uploaded product image for each exact phone-model and colour combination. */
  variant_images?: Record<string, Record<string, string>>;
};

export const productsQuery = queryOptions({
  queryKey: ["products", "public"],
  queryFn: async () => {
    return await getPublicProducts() as Product[];
  },
  refetchInterval: 45 * 60 * 1000,
});

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["products", "public", id],
    queryFn: async () => {
      const products = await getPublicProducts() as Product[];
      return products.find((product) => product.id === id) ?? null;
    },
    refetchInterval: 45 * 60 * 1000,
  });
