import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";

const statusSchema = z.enum(["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed", "cancelled"]);
const paidOrderStatuses = new Set(["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed"]);

const STATUS_COPY: Record<string, { subject: string; title: string; message: string }> = {
  processing: { subject: "Your order is being prepared", title: "We're preparing your order", message: "Your payment is confirmed and our team is now preparing your items." },
  ready_for_collection: { subject: "Your order is ready for collection", title: "Your order is ready for collection", message: "Your order is ready for collection at Ngara Tech Hub. Please visit the shop and provide your order reference when collecting it." },
  ready_for_dispatch: { subject: "Your order is ready for dispatch", title: "Your order is ready for dispatch", message: "Your order is ready for dispatch. Our team will coordinate the delivery arrangements." },
  shipped: { subject: "Your order is on its way", title: "Your order is on its way", message: "Your order has been dispatched for delivery. Please keep your phone available in case our team needs to reach you." },
  delivered: { subject: "Your order delivery is confirmed", title: "Your order has been delivered", message: "Your order has been marked as delivered. Thank you for choosing Ngara Tech Hub." },
  completed: { subject: "Your Ngara Tech Hub order is complete", title: "Your order is complete", message: "Thank you for shopping with Ngara Tech Hub. We appreciate your business and welcome your feedback." },
  cancelled: { subject: "An update about your order", title: "Your order was cancelled", message: "Your order has been cancelled. If a refund is due, our team will contact you with the refund update." },
};

export const updateShopOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
    status: statusSchema,
    cancellation: z.object({
      reason: z.enum(["customer_request", "item_unavailable", "payment_or_order_issue", "other"]),
      refundStatus: z.enum(["pending", "completed", "not_required"]),
      refundReference: z.string().trim().max(120).optional().nullable(),
    }).optional(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!isAdmin) throw new Error("You don't have permission to update orders.");

    const [{ supabaseAdmin }, { sendTemplateEmail }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("@/lib/email-templates/send-email"),
    ]);
    const { data: order, error: loadError } = await supabaseAdmin.from("orders")
      .select("id,customer_name,customer_email,customer_phone,status,fulfilment_method,delivery_address")
      .eq("id", data.orderId).maybeSingle();
    if (loadError || !order) throw new Error("Order not found.");

    // Prevent an administrator from changing the status history of their own customer order.
    // This keeps first-order promotion eligibility from being manipulated through self-service admin actions.
    const { data: authResult, error: authError } = await context.supabase.auth.getUser();
    if (authError || !authResult.user) throw new Error("Your session has expired. Please sign in again.");
    const adminEmail = authResult.user.email?.trim().toLowerCase();
    const orderEmail = order.customer_email?.trim().toLowerCase();
    let adminPhone: string | null = null;
    let orderPhone: string | null = null;
    try { if (authResult.user.phone) adminPhone = normalizeKenyanPhone(authResult.user.phone); } catch { /* no valid auth phone */ }
    try { if (order.customer_phone) orderPhone = normalizeKenyanPhone(order.customer_phone); } catch { /* legacy phone format */ }
    if ((adminEmail && orderEmail && adminEmail === orderEmail) || (adminPhone && orderPhone && adminPhone === orderPhone)) {
      throw new Error("You cannot change the order status of an order placed using your own account or phone number.");
    }

    if (order.status === "pending_payment" || order.status === "payment_failed") {
      throw new Error("Only paid orders can be moved through fulfilment.");
    }
    if (order.status === data.status) return { updated: false, emailSent: false };
    if (data.status === "completed" && order.status !== "delivered") {
      throw new Error("An order can only be completed after it has been marked delivered or collected.");
    }
    if (order.status === "completed") {
      throw new Error("This order is already completed and cannot be changed.");
    }
    if (data.status === "cancelled" && !data.cancellation) {
      throw new Error("Cancellation details are required.");
    }
    if (data.status !== "cancelled" && data.cancellation) {
      throw new Error("Cancellation details can only be saved when cancelling an order.");
    }

    const updatePayload: Record<string, unknown> = { status: data.status };
    if (data.status === "paid") updatePayload.paid_at = new Date().toISOString();
    if (data.status === "completed") updatePayload.completed_at = new Date().toISOString();
    if (data.status === "cancelled" && data.cancellation) {
      updatePayload.cancellation_reason = data.cancellation.reason;
      updatePayload.refund_status = paidOrderStatuses.has(order.status) ? data.cancellation.refundStatus : "not_required";
      updatePayload.refund_reference = data.cancellation.refundReference?.trim() || null;
      updatePayload.refunded_at = data.cancellation.refundStatus === "completed" ? new Date().toISOString() : null;
    }
    const { error: updateError } = await supabaseAdmin.from("orders")
      .update(updatePayload).eq("id", data.orderId);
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
            message: data.status === "cancelled" && data.cancellation
              ? (data.cancellation.refundStatus === "completed"
                ? "Your order has been cancelled. Your refund has been processed. Please allow the normal M-Pesa or bank processing time for it to reflect."
                : data.cancellation.refundStatus === "pending"
                  ? "Your order has been cancelled. Your refund is pending and our team will update you once it has been processed."
                  : "Your order has been cancelled. No refund will be issued for this order.")
              : update.message,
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
