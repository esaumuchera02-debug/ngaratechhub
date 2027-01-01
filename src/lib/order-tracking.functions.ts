import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createPrintTrackingUrl, createShopTrackingUrl, verifyOrderTrackingToken } from "@/lib/order-tracking";
import { createHash } from "node:crypto";

export const getGuestShopOrderStatus = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ token: z.string().min(40).max(1024) }).parse(input))
  .handler(async ({ data }) => {
    let orderId: string | null = null;
    try { orderId = verifyOrderTrackingToken(data.token, "shop"); } catch { return null; }
    if (!orderId) return null;

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("orders")
      .select("id,status,amount_kes,fulfilment_method,created_at,paid_at,delivery_method,delivery_zone,delivery_fee_kes")
      .eq("id", orderId).maybeSingle();
    if (error || !order) return null;

    const { data: payment } = await supabaseAdmin.from("mpesa_payments")
      .select("status,mpesa_receipt_number,updated_at")
      .eq("order_id", orderId).order("created_at", { ascending: false }).limit(1).maybeSingle();

    // Never expose customer contact details, addresses, cart contents or payment payloads.
    return {
      reference: order.id.slice(0, 8).toUpperCase(),
      status: order.status,
      amountKes: order.amount_kes,
      fulfilmentMethod: order.fulfilment_method,
      deliveryMethod: order.delivery_method,
      deliveryZone: order.delivery_zone,
      deliveryFeeKes: order.delivery_fee_kes,
      createdAt: order.created_at,
      paidAt: order.paid_at,
      paymentStatus: payment?.status ?? (order.paid_at ? "success" : "pending"),
      receiptNumber: payment?.mpesa_receipt_number ?? null,
      updatedAt: payment?.updated_at ?? order.paid_at ?? order.created_at,
    };
  });


export const lookupGuestOrderTracking = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({
    kind: z.enum(["shop", "print"]),
    reference: z.string().trim().min(6).max(40),
    identifier: z.string().trim().min(7).max(255),
  }).parse(input))
  .handler(async ({ data }) => {
    const reference = data.reference.trim().toUpperCase();
    const identifier = data.identifier.trim();
    const identifierKey = createHash("sha256")
      .update(`${data.kind}:${reference}:${identifier.toLowerCase()}`)
      .digest("hex");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: allowed, error: rateError } = await supabaseAdmin.rpc("consume_public_rate_limit", {
      p_scope: "guest-order-tracking",
      p_key_hash: identifierKey,
      p_limit: 6,
      p_window_seconds: 3600,
    });
    if (rateError || !allowed) {
      return { success: false as const, message: "We couldn't verify those details. Check them and try again later." };
    }

    const { data: orderId, error } = await supabaseAdmin.rpc("lookup_guest_order", {
      p_kind: data.kind,
      p_reference: reference,
      p_identifier: identifier,
    });
    if (error || typeof orderId !== "string") {
      return { success: false as const, message: "We couldn't find an order matching those details. Check your reference and email or phone." };
    }

    return {
      success: true as const,
      trackingPath: data.kind === "shop"
        ? createShopTrackingUrl(orderId).replace("https://www.ngaratech.co.ke", "")
        : createPrintTrackingUrl(orderId).replace("https://www.ngaratech.co.ke", ""),
    };
  });
