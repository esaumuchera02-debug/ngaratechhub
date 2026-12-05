import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export type Product = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number | null;
  image_url: string | null;
  in_stock: boolean;
  active: boolean;
};

/**
 * Builds a readable, stable URL segment from a product name.
 * The short ID suffix guarantees uniqueness without requiring a database migration.
 */
export function productSlug(product: Pick<Product, "id" | "name">): string {
  const nameSlug = product.name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72)
    .replace(/-+$/g, "") || "product";

  return `${nameSlug}-${product.id.slice(0, 8).toLowerCase()}`;
}

export const productsQuery = queryOptions({
  queryKey: ["products", "public"],
  queryFn: async () => {
    const { data, error } = await supabase
      .from("products")
      .select("id,name,description,category,price,image_url,in_stock,active,updated_at")
      .eq("active", true)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return (data ?? []) as Product[];
  },
});

export const productQuery = (id: string) =>
  queryOptions({
    queryKey: ["products", "public", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("id,name,description,category,price,image_url,in_stock,active")
        .eq("id", id)
        .eq("active", true)
        .maybeSingle();
      if (error) throw error;
      return (data as Product | null) ?? null;
    },
  });
