import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export const getActiveProductBundles = createServerFn({ method: "GET" })
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const now = new Date().toISOString();
    const { data, error } = await (supabaseAdmin as any).from("product_bundles")
      .select("id,title,description,product_ids,bundle_price,starts_at,ends_at")
      .eq("active", true).or(`starts_at.is.null,starts_at.lte.${now}`)
      .or(`ends_at.is.null,ends_at.gt.${now}`).order("created_at", { ascending: false }).limit(20);
    if (error) throw new Error("Product offers are temporarily unavailable.");
    return data ?? [];
  });

export const getFrequentlyBoughtTogether = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ productId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: ids, error } = await (supabaseAdmin as any).rpc("get_frequently_bought_together", {
      p_product_id: data.productId, p_limit: 4,
    });
    if (error) throw new Error("Recommendations are temporarily unavailable.");
    const productIds = (ids ?? []).map((row: { product_id: string }) => row.product_id);
    if (!productIds.length) return [];
    const { data: products, error: productsError } = await (supabaseAdmin as any).from("products")
      .select("id,name,price,image_url,category,compatible_models,available_colours").in("id", productIds).eq("active", true).eq("in_stock", true);
    if (productsError) throw new Error("Recommendations are temporarily unavailable.");
    const byId = new Map((products ?? []).map((product: { id: string }) => [product.id, product]));
    return (ids ?? []).flatMap((row: { product_id: string; co_purchase_count: number }) => {
      const product = byId.get(row.product_id);
      return product ? [{ ...product, coPurchaseCount: Number(row.co_purchase_count) }] : [];
    });
  });

