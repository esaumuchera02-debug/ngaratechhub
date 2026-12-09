import { createServerFn } from "@tanstack/react-start";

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

function productStoragePath(value: string | null | undefined): string | null {
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) {
    try {
      const pathname = new URL(value).pathname;
      const marker = "/storage/v1/object/sign/product-images/";
      const index = pathname.indexOf(marker);
      return index >= 0 ? decodeURIComponent(pathname.slice(index + marker.length)) : null;
    } catch { return null; }
  }
  return value.startsWith("/") ? null : value;
}

export const getPublicProducts = createServerFn({ method: "GET" })
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("products")
      .select(PRODUCT_FIELDS).eq("active", true).order("created_at", { ascending: false });
    if (error) throw new Error("Products are temporarily unavailable.");

    const products = (data ?? []) as ProductRow[];
    const values = new Set<string>();
    for (const product of products) {
      if (product.image_url) values.add(product.image_url);
      for (const value of Object.values(product.colour_images ?? {})) if (value) values.add(value);
      for (const images of Object.values(product.variant_images ?? {})) {
        for (const value of Object.values(images ?? {})) if (value) values.add(value);
      }
    }
    const paths = [...new Set([...values].map(productStoragePath).filter((path): path is string => Boolean(path)))];
    const signedByPath = new Map<string, string>();
    if (paths.length) {
      const { data: signed, error: signError } = await supabaseAdmin.storage.from("product-images").createSignedUrls(paths, 60 * 60);
      if (signError) {
        console.error("[PRODUCT IMAGES] Could not sign active catalogue images", signError.message);
      } else {
        for (const item of signed ?? []) {
          if (item.path && item.signedUrl) signedByPath.set(item.path, item.signedUrl);
        }
      }
    }
    const resolveImage = (value: string | null | undefined) => {
      if (!value) return null;
      const path = productStoragePath(value);
      return path ? signedByPath.get(path) ?? null : value;
    };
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
