import { createServerFn } from "@tanstack/react-start";
import { createHash, randomBytes } from "node:crypto";
import { z } from "zod";

const emailSchema = z.string().trim().email().max(255).transform((value) => value.toLowerCase());
const cartSchema = z.array(z.object({
  id: z.string().uuid(),
  qty: z.number().int().min(1).max(50),
  phoneModel: z.string().trim().max(100).optional().default(""),
  colour: z.string().trim().max(60).optional().default(""),
})).min(1).max(30);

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
      .select("id,name,price,image_url,category").in("id", productIds).eq("active", true).eq("in_stock", true);
    if (productsError) throw new Error("Recommendations are temporarily unavailable.");
    const byId = new Map((products ?? []).map((product: { id: string }) => [product.id, product]));
    return (ids ?? []).flatMap((row: { product_id: string; co_purchase_count: number }) => {
      const product = byId.get(row.product_id);
      return product ? [{ ...product, coPurchaseCount: Number(row.co_purchase_count) }] : [];
    });
  });

export const saveAbandonedCartConsent = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    customerName: z.string().trim().min(1).max(100),
    email: emailSchema,
    phone: z.string().trim().min(10).max(16),
    items: cartSchema,
    consent: z.literal(true),
  }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ids = [...new Set(data.items.map((item) => item.id))];
    const { data: products, error } = await (supabaseAdmin as any).from("products")
      .select("id,name,price,active,in_stock").in("id", ids);
    if (error || !products || products.length !== ids.length) throw new Error("We couldn't save your cart. Please try again.");
    const byId = new Map(products.map((product: { id: string }) => [product.id, product]));
    const snapshot = data.items.map((item) => {
      const product = byId.get(item.id);
      if (!product || !product.active || !product.in_stock || product.price == null) throw new Error("A product in your cart is no longer available.");
      return { product_id: product.id, name: product.name, unit_price_kes: Number(product.price), quantity: item.qty,
        ...(item.phoneModel ? { phone_model: item.phoneModel } : {}), ...(item.colour ? { colour: item.colour } : {}) };
    });
    const subtotal = Math.round(snapshot.reduce((sum, item) => sum + item.unit_price_kes * item.quantity, 0));
    if (!Number.isSafeInteger(subtotal) || subtotal < 1) throw new Error("This cart cannot be saved for recovery.");
    const token = randomBytes(32).toString("hex");
    const recoveryTokenHash = createHash("sha256").update(token).digest("hex");
    const now = new Date().toISOString();
    const { error: preferenceError } = await (supabaseAdmin as any).from("customer_preferences").upsert({
      email: data.email, phone: data.phone, marketing_opt_in: false, abandoned_cart_opt_in: true, updated_at: now,
    }, { onConflict: "email,phone" });
    if (preferenceError) throw new Error("We couldn't save your reminder preference.");
    const { error: cartError } = await (supabaseAdmin as any).from("abandoned_carts").insert({
      customer_email: data.email, customer_phone: data.phone, customer_name: data.customerName,
      cart_items: snapshot, subtotal_kes: subtotal, recovery_token_hash: recoveryTokenHash,
      consented_at: now, status: "open", created_at: now, updated_at: now,
    });
    if (cartError) throw new Error("We couldn't save your cart for a reminder.");
    return { saved: true };
  });

export const getMyLoyaltyPoints = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ email: emailSchema }).parse(input))
  .handler(async ({ data }) => {
    // This lookup is intentionally not exposed to the storefront until customer
    // identity verification is added; use admin reporting for balances meanwhile.
    void data;
    throw new Error("Please contact Ngara Tech Hub to check your rewards balance.");
  });
