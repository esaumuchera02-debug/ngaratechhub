import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";
import { z } from "zod";
import { createHash } from "node:crypto";

const walkInInput = z.object({
  customerName: z.string().trim().min(1).max(100),
  phone: z.string().trim().min(10).max(16),
  mode: z.enum(["products", "custom"]),
  items: z.array(z.object({
    id: z.string().uuid(),
    quantity: z.number().int().min(1).max(50),
  })).max(30).default([]),
  customAmountKes: z.number().int().min(1).max(250000).optional(),
  description: z.string().trim().max(160).optional(),
}).superRefine((value, ctx) => {
  if (value.mode === "products" && value.items.length === 0) {
    ctx.addIssue({ code: "custom", message: "Add at least one in-stock product." });
  }
  if (value.mode === "custom" && (!value.customAmountKes || !value.description?.trim())) {
    ctx.addIssue({ code: "custom", message: "Enter a sale description and a valid amount." });
  }
});

export const initiateWalkInMpesa = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => walkInInput.parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (roleError || !isAdmin) throw new Error("Only administrators can initiate walk-in payments.");

    const phone = normalizeKenyanPhone(data.phone);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Avoid creating multiple live prompts for the same customer phone.
    const recentSince = new Date(Date.now() - 5 * 60 * 1000).toISOString();
    const { data: activeOrders, error: activeError } = await supabaseAdmin.from("orders")
      .select("id").eq("customer_phone", phone).eq("status", "pending_payment")
      .gte("created_at", recentSince).limit(1);
    if (activeError) throw new Error("Could not check for an existing payment request. Please try again.");
    if (activeOrders?.length) throw new Error("This customer already has a recent M-PESA prompt pending. Check the Orders tab before sending another.");

    // Per-admin/per-phone rate limit. The key is hashed with the server secret.
    const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
    if (!secret) throw new Error("Payment protection is not configured.");
    const rateKey = createHash("sha256").update(secret).update(":walkin:").update(context.userId).update(":").update(phone).digest("hex");
    const { data: allowed, error: rateError } = await supabaseAdmin.rpc("consume_public_rate_limit", {
      p_scope: "walkin_mpesa_admin",
      p_key_hash: rateKey,
      p_limit: 3,
      p_window_seconds: 900,
    });
    if (rateError || allowed !== true) throw new Error("Too many walk-in payment prompts. Please wait before trying again.");

    let snapshot: Array<{ product_id?: string; name: string; unit_price_kes: number; quantity: number; sale_type?: string }>;
    let amountKes: number;
    if (data.mode === "products") {
      const ids = [...new Set(data.items.map((item) => item.id))];
      if (ids.length !== data.items.length) throw new Error("Each product should appear only once in the sale.");
      const { data: products, error } = await supabaseAdmin.from("products")
        .select("id,name,price,in_stock,active").in("id", ids);
      if (error || !products || products.length !== ids.length) throw new Error("Could not verify the selected products.");
      const byId = new Map(products.map((product) => [product.id, product]));
      snapshot = data.items.map((item) => {
        const product = byId.get(item.id);
        if (!product || !product.active || !product.in_stock || product.price == null || Number(product.price) <= 0) {
          throw new Error("One or more selected products are unavailable or have no valid price.");
        }
        return {
          product_id: product.id,
          name: product.name,
          unit_price_kes: Number(product.price),
          quantity: item.quantity,
          sale_type: "walk_in_inventory",
        };
      });
      amountKes = Math.round(snapshot.reduce((sum, item) => sum + item.unit_price_kes * item.quantity, 0));
    } else {
      amountKes = Number(data.customAmountKes);
      snapshot = [{
        name: data.description!.trim(),
        unit_price_kes: amountKes,
        quantity: 1,
        sale_type: "walk_in_custom",
      }];
    }
    if (!Number.isSafeInteger(amountKes) || amountKes < 1 || amountKes > 250000) {
      throw new Error("The sale total must be between KES 1 and KES 250,000.");
    }

    const { data: order, error: orderError } = await supabaseAdmin.from("orders").insert({
      customer_name: data.customerName,
      customer_email: null,
      customer_phone: phone,
      items: snapshot,
      amount_kes: amountKes,
      status: "pending_payment",
      fulfilment_method: "pickup",
      delivery_address: null,
      delivery_distance_km: null,
      delivery_fee_kes: 0,
      discount_kes: 0,
    }).select("id").single();
    if (orderError || !order) throw new Error("Could not create the walk-in sale. Please try again.");

    const { data: payment, error: paymentError } = await supabaseAdmin.from("mpesa_payments").insert({
      order_id: order.id,
      phone_number: phone,
      amount_kes: amountKes,
      status: "initiated",
    }).select("id").single();
    if (paymentError || !payment) {
      await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
      throw new Error("Could not prepare the M-PESA payment. Please try again.");
    }

    let requestAccepted = false;
    try {
      const { createDarajaPassword, getDarajaAccessToken, getDarajaConfig, postDarajaJson } = await import("@/lib/mpesa.server");
      const config = getDarajaConfig();
      const token = await getDarajaAccessToken(config);
      const { timestamp, password } = createDarajaPassword(config);
      const { response, result } = await postDarajaJson<{
        MerchantRequestID?: string;
        CheckoutRequestID?: string;
        ResponseCode?: string;
        ResponseDescription?: string;
        errorCode?: string;
        errorMessage?: string;
      }>(config, token, "/mpesa/stkpush/v1/processrequest", {
        BusinessShortCode: config.shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: config.transactionType,
        Amount: amountKes,
        PartyA: phone,
        PartyB: config.partyB,
        PhoneNumber: phone,
        CallBackURL: config.callbackUrl,
        AccountReference: `NTH-WI-${order.id.slice(0, 8)}`,
        TransactionDesc: "Ngara Tech Hub walk-in sale",
      }, "Walk-in M-PESA STK Push");
      if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) {
        throw new Error("Daraja did not accept the payment prompt.");
      }
      requestAccepted = true;
      const { error: trackingError } = await supabaseAdmin.from("mpesa_payments").update({
        merchant_request_id: result.MerchantRequestID ?? null,
        checkout_request_id: result.CheckoutRequestID,
        status: "pending",
        updated_at: new Date().toISOString(),
      }).eq("id", payment.id);
      if (trackingError) throw new Error("The prompt was sent but payment tracking could not be saved.");
      return { orderId: order.id, amountKes, checkoutRequestId: result.CheckoutRequestID };
    } catch (error) {
      if (!requestAccepted) {
        await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
        await supabaseAdmin.from("mpesa_payments").update({
          status: "failed",
          result_description: "The walk-in STK request was not accepted.",
          updated_at: new Date().toISOString(),
        }).eq("id", payment.id);
        console.error("[ADMIN] Walk-in STK request failed", {
          message: error instanceof Error ? error.message : "Unknown error",
        });
        throw new Error("We couldn't send the M-PESA prompt. Check the number and try again.");
      }
      throw new Error("The M-PESA prompt was sent, but tracking is delayed. Do not send another prompt; refresh Orders and check payment status.");
    }
  });
