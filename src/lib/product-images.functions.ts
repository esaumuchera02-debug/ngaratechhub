import { createServerFn } from "@tanstack/react-start";
import { productImageRequestUrl } from "./product-image-path";

type ProductRow = {
  id: string;
  name: string;
  description: string | null;
  category: string;
  price: number | null;
  image_url: string | null;
  in_stock: boolean;
  active: boolean;
  compatible_models: string[] | null;
  available_colours: string[] | null;
  model_colours: Record<string, string[]> | null;
  colour_images: Record<string, string> | null;
  variant_images: Record<string, Record<string, string>> | null;
};

const PRODUCT_FIELDS = "id,name,description,category,price,image_url,in_stock,active,compatible_models,available_colours,model_colours,colour_images,variant_images";

export const getPublicProducts = createServerFn({ method: "GET" })
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("products")
      .select(PRODUCT_FIELDS).eq("active", true).order("created_at", { ascending: false });
    if (error) throw new Error("Products are temporarily unavailable.");

    const products = (data ?? []) as ProductRow[];
    // The image endpoint checks that the product is still active on every request.
    // No reusable storage bearer links are exposed to catalogue visitors.
    const resolveImage = (value: string | null | undefined) => productImageRequestUrl(value);
    return products.map((product) => ({
      ...product,
      image_url: resolveImage(product.image_url),
      colour_images: Object.fromEntries(Object.entries(product.colour_images ?? {}).map(([key, value]) => [key, resolveImage(value)]).filter((entry): entry is [string, string] => Boolean(entry[1]))),
      variant_images: Object.fromEntries(Object.entries(product.variant_images ?? {}).map(([model, images]) => [
        model,
        Object.fromEntries(Object.entries(images ?? {}).map(([colour, value]) => [colour, resolveImage(value)]).filter((entry): entry is [string, string] => Boolean(entry[1]))),
      ])),
    }));
  });
