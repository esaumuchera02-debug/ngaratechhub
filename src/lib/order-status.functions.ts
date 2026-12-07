import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const statusSchema = z.enum(["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "cancelled"]);

const STATUS_COPY: Record<string, { subject: string; title: string; message: string }> = {
  processing: { subject: "Your order is being prepared", title: "We're preparing your order", message: "Your payment is confirmed and our team is now preparing your items." },
  ready_for_collection: { subject: "Your order is ready for collection", title: "Your order is ready for collection", message: "Your order is ready for collection at Ngara Tech Hub. Please visit the shop and provide your order reference when collecting it." },
  ready_for_dispatch: { subject: "Your order is ready for dispatch", title: "Your order is ready for dispatch", message: "Your order is ready for dispatch. Our team will coordinate the delivery arrangements." },
  shipped: { subject: "Your order is on its way", title: "Your order is on its way", message: "Your order has been dispatched for delivery. Please keep your phone available in case our team needs to reach you." },
  delivered: { subject: "Your order is complete — how did we do?", title: "Your order is marked complete", message: "Thank you for choosing Ngara Tech Hub. We hope everything arrived safely and met your expectations." },
  cancelled: { subject: "An update about your order", title: "Your order was cancelled", message: "Your order status has been updated to cancelled. Please contact our team if you need help." },
};

export const updateShopOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
    status: statusSchema,
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("You don't have permission to update orders.");

    const [{ supabaseAdmin }, { sendTemplateEmail }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("@/lib/email-templates/send-email"),
    ]);
    const { data: order, error: loadError } = await supabaseAdmin.from("orders")
      .select("id,customer_name,customer_email,status,fulfilment_method,delivery_address")
      .eq("id", data.orderId).maybeSingle();
    if (loadError || !order) throw new Error("Order not found.");

    if (order.status === "pending_payment" || order.status === "payment_failed") {
      throw new Error("Only paid orders can be moved through fulfilment.");
    }
    if (order.status === data.status) return { updated: false, emailSent: false };

    const { error: updateError } = await supabaseAdmin.from("orders")
      .update({ status: data.status }).eq("id", data.orderId);
    if (updateError) {
      // Report only the Supabase project host (never keys or credentials) so a
      // mismatch between the browser, migration and server projects is visible.
      const serverSupabaseHost = (() => {
        try { return new URL(process.env["SUPABASE_URL"] ?? "").host || "unavailable"; }
        catch { return "unavailable"; }
      })();
      console.error("[ADMIN] Order status update failed", {
        orderId: data.orderId,
        requestedStatus: data.status,
        serverSupabaseHost,
        code: updateError.code,
        message: updateError.message,
        details: updateError.details,
        hint: updateError.hint,
      });
      const code = updateError.code ? " (code: " + updateError.code + ")" : "";
      const details = updateError.details ? " Details: " + updateError.details : "";
      const hint = updateError.hint ? " Hint: " + updateError.hint : "";
      throw new Error(
        "Order status update failed: " + updateError.message + code +
        details + hint + " [Server Supabase host: " + serverSupabaseHost + "]"
      );
    }

    const update = STATUS_COPY[data.status];
    let emailSent = false;
    let emailError: string | null = null;
    if (order.customer_email && update) {
      try {
        await sendTemplateEmail("order_status_update", order.customer_email, {
          templateData: {
            name: order.customer_name,
            orderId: order.id,
            status: data.status,
            statusTitle: update.title,
            message: update.message,
            fulfilmentMethod: order.fulfilment_method,
            deliveryAddress: order.delivery_address,
          },
          idempotencyKey: `order-status:${order.id}:${data.status}`,
        });
        emailSent = true;
      } catch (error) {
        emailError = error instanceof Error ? error.message : "Email delivery failed";
        console.error("[EMAIL] Order status update failed", { orderId: order.id, status: data.status, message: emailError });
      }
    }
    return { updated: true, emailSent, emailError };
  });
