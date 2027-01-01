import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";
import type { Database } from "@/integrations/supabase/types";
import { createShopTrackingUrl } from "@/lib/order-tracking";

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
      .select("id,customer_name,customer_email,customer_phone,status,fulfilment_method,delivery_address,ready_for_collection_at,collection_reminder_sent_at")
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

    const updatePayload: Database["public"]["Tables"]["orders"]["Update"] & { collection_reminder_48h_sent_at?: string | null } = { status: data.status };
    if (data.status === "ready_for_collection") { updatePayload.ready_for_collection_at = new Date().toISOString(); updatePayload.collection_reminder_sent_at = null; updatePayload.collection_reminder_48h_sent_at = null; }
    if (data.status === "paid") updatePayload["paid_at"] = new Date().toISOString();
    if (data.status === "completed") updatePayload["completed_at"] = new Date().toISOString();
    if (data.status === "cancelled" && data.cancellation) {
      updatePayload["cancellation_reason"] = data.cancellation.reason;
      updatePayload["refund_status"] = paidOrderStatuses.has(order.status) ? data.cancellation.refundStatus : "not_required";
      updatePayload["refund_reference"] = data.cancellation.refundReference?.trim() || null;
      updatePayload["refunded_at"] = data.cancellation.refundStatus === "completed" ? new Date().toISOString() : null;
    }
    const { error: updateError } = await supabaseAdmin.from("orders")
      .update(updatePayload as never).eq("id", data.orderId);
    if (updateError) {
      console.error("[ADMIN] Order status update failed", {
        orderId: data.orderId,
        requestedStatus: data.status,
        code: updateError.code,
        message: updateError.message,
        details: updateError.details,
        hint: updateError.hint,
      });
      throw new Error("Could not update order status. Please refresh and try again.");
    }

    const update = STATUS_COPY[data.status];
    let emailSent = false;
    let emailError: string | null = null;
    if (order.customer_email && update) {
      try {
        const emailResult = await sendTemplateEmail("order_status_update", order.customer_email, {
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
            trackingUrl: createShopTrackingUrl(order.id),
          },
          idempotencyKey: `order-status:${order.id}:${data.status}`,
        });
        emailSent = emailResult.sent;
        if (!emailResult.sent) {
          emailError = emailResult.reason === "recipient_suppressed"
            ? "Recipient email is suppressed by the mail provider; no email was sent."
            : "Email is scheduled for later delivery; it has not been sent yet.";
        }
      } catch (error) {
        emailError = error instanceof Error ? error.message : "Email delivery failed";
        console.error("[EMAIL] Order status update failed", { orderId: order.id, status: data.status, message: emailError });
      }
    }
    return {
      updated: true,
      emailSent,
      emailStatus: order.customer_email
        ? (emailSent ? "sent" : emailError ? "not_sent" : "not_attempted")
        : "no_recipient",
      emailError,
    };
  });


export const sendShopCollectionReminder = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: isAdmin, error: roleError } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (roleError || !isAdmin) throw new Error("You don't have permission to send collection reminders.");
    const [{ supabaseAdmin }, { sendTemplateEmail }] = await Promise.all([
      import("@/integrations/supabase/client.server"), import("@/lib/email-templates/send-email"),
    ]);
    const { data: order, error } = await supabaseAdmin.from("orders")
      .select("id,customer_name,customer_email,customer_phone,status,fulfilment_method,ready_for_collection_at,collection_reminder_sent_at")
      .eq("id", data.orderId).maybeSingle();
    if (error) {
      console.error("[COLLECTION REMINDER] Failed to load shop order", {
        orderId: data.orderId,
        code: error.code,
        message: error.message,
        details: error.details,
        hint: error.hint,
      });
      if (error.code === "42703" || /ready_for_collection_at|collection_reminder_sent_at|column .* does not exist/i.test(error.message)) {
        throw new Error("Collection reminder tracking columns are missing. Apply database migration 0032_collection_reminders.sql, then try again.");
      }
      throw new Error("A database error prevented the order from loading. Check the server logs for the exact cause.");
    }
    if (!order) throw new Error("Order not found. Refresh the orders list and try again.");
    if (order.status !== "ready_for_collection" || order.fulfilment_method === "delivery") throw new Error("Only orders awaiting store collection can be reminded.");
    if (!order.customer_email) throw new Error("This customer has no email address. Use WhatsApp instead.");
    if (order.collection_reminder_sent_at) throw new Error("A collection reminder has already been sent for this ready status.");
    const sent = await sendTemplateEmail("collection_reminder", order.customer_email, {
      templateData: { name: order.customer_name, reference: order.id.slice(0, 8).toUpperCase(), kind: "shop order", trackingUrl: createShopTrackingUrl(order.id) },
      idempotencyKey: `collection-reminder:shop:${order.id}:${order.ready_for_collection_at || "legacy"}`,
    });
    if (sent.sent) {
      const { error: saveError } = await supabaseAdmin.from("orders")
        .update({ collection_reminder_sent_at: new Date().toISOString() }).eq("id", order.id).eq("status", "ready_for_collection").is("collection_reminder_sent_at", null);
      if (saveError) throw new Error("Email sent, but the reminder record could not be saved. Please contact support before retrying.");
    }
    return { sent: sent.sent };
  });
