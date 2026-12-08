import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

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
    const { data, error } = await supabase
      .from("products")
      .select("id,name,description,category,price,image_url,in_stock,active,compatible_models,available_colours,model_colours,colour_images,variant_images")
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
        .select("id,name,description,category,price,image_url,in_stock,active,compatible_models,available_colours,model_colours,colour_images,variant_images")
        .eq("id", id)
        .eq("active", true)
        .maybeSingle();
      if (error) throw error;
      return (data as Product | null) ?? null;
    },
  });
