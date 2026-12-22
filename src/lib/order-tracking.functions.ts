import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { createHash } from "node:crypto";
import { verifyOrderTrackingToken } from "@/lib/order-tracking";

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
