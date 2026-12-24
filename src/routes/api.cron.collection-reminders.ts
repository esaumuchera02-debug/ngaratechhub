import { createFileRoute } from "@tanstack/react-router";
import { authenticateCollectionReminderRequest } from "@/lib/collection-reminder-cron-auth";
import { createShopTrackingUrl, createPrintTrackingUrl, createOrderTrackingToken } from "@/lib/order-tracking";
import { createHash } from "node:crypto";

export const Route = createFileRoute("/api/cron/collection-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        // The expected secret comes only from the server runtime, never from a request header.
        const authError = await authenticateCollectionReminderRequest(
          request,
          process.env["COLLECTION_REMINDER_CRON_SECRET"],
        );
        if (authError) return authError;
        const [{ supabaseAdmin }, { sendTemplateEmail }] = await Promise.all([
          import("@/integrations/supabase/client.server"),
          import("@/lib/email-templates/send-email"),
        ]);
        const cutoff24h = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const cutoff48h = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
        const summary = { shopSent: 0, shop48hSent: 0, printSent: 0, print48hSent: 0, skipped: 0, failed: 0 };
        const { data: shopOrders, error: shopError } = await supabaseAdmin.from("orders")
          .select("id,customer_name,customer_email,ready_for_collection_at")
          .eq("status", "ready_for_collection").neq("fulfilment_method", "delivery")
          .lte("ready_for_collection_at", cutoff24h).is("collection_reminder_sent_at", null).limit(100);
        if (shopError) throw new Error("Could not load shop collection reminders.");
        for (const order of shopOrders ?? []) {
          if (!order.customer_email) { summary.skipped++; continue; }
          try {
            const sent = await sendTemplateEmail("collection_reminder", order.customer_email, {
              templateData: { name: order.customer_name, reference: order.id.slice(0, 8).toUpperCase(), kind: "shop order", reminderHours: 24, trackingUrl: createShopTrackingUrl(order.id) },
              idempotencyKey: `collection-reminder:shop:${order.id}:${order.ready_for_collection_at}`,
            });
            if (sent.sent) {
              const { error } = await supabaseAdmin.from("orders").update({ collection_reminder_sent_at: new Date().toISOString() })
                .eq("id", order.id).eq("status", "ready_for_collection").is("collection_reminder_sent_at", null);
              if (error) throw error;
              summary.shopSent++;
            } else summary.skipped++;
          } catch (error) {
            summary.failed++;
            console.error("[COLLECTION REMINDER] Shop reminder failed", { orderId: order.id, message: error instanceof Error ? error.message : "Unknown error" });
          }
        }
        const { data: printOrders, error: printError } = await supabaseAdmin.from("enquiries")
          .select("id,name,email,service,print_reference,tracking_token_hash,ready_for_collection_at")
          .eq("kind", "print_order").eq("print_status", "ready_for_collection")
          .lte("ready_for_collection_at", cutoff24h).is("collection_reminder_sent_at", null).limit(100);
        if (printError) throw new Error("Could not load print collection reminders.");
        for (const order of printOrders ?? []) {
          if (!order.email) { summary.skipped++; continue; }
          try {
            const sent = await sendTemplateEmail("collection_reminder", order.email, {
              templateData: { name: order.name, reference: order.print_reference || order.id.slice(0, 8).toUpperCase(), kind: "print job", service: order.service, reminderHours: 24, trackingUrl: "tracking_token_hash" in order && order.tracking_token_hash === createHash("sha256").update(createOrderTrackingToken(order.id, "print")).digest("hex") ? createPrintTrackingUrl(order.id) : null },
              idempotencyKey: `collection-reminder:print:${order.id}:${order.ready_for_collection_at}`,
            });
            if (sent.sent) {
              // Migration 0032 added this column to `enquiries`; the generated client types have not caught up.
              const { error } = await supabaseAdmin.from("enquiries").update({ collection_reminder_sent_at: new Date().toISOString() } as never)
                .eq("id", order.id).eq("print_status", "ready_for_collection").is("collection_reminder_sent_at", null);
              if (error) throw error;
              summary.printSent++;
            } else summary.skipped++;
          } catch (error) {
            summary.failed++;
            console.error("[COLLECTION REMINDER] Print reminder failed", { orderId: order.id, message: error instanceof Error ? error.message : "Unknown error" });
          }
        }
        // Send a second reminder at 48 hours, but only when the first reminder
        // was successfully sent and the order is still waiting for collection.
        const { data: shop48hOrders, error: shop48hError } = await supabaseAdmin.from("orders")
          .select("id,customer_name,customer_email,ready_for_collection_at")
          .eq("status", "ready_for_collection").neq("fulfilment_method", "delivery")
          .lte("ready_for_collection_at", cutoff48h).lte("collection_reminder_sent_at", cutoff24h)
          .is("collection_reminder_48h_sent_at", null).limit(100);
        if (shop48hError) throw new Error("Could not load second shop collection reminders.");
        for (const order of shop48hOrders ?? []) {
          if (!order.customer_email) { summary.skipped++; continue; }
          try {
            const sent = await sendTemplateEmail("collection_reminder", order.customer_email, {
              templateData: { name: order.customer_name, reference: order.id.slice(0, 8).toUpperCase(), kind: "shop order", reminderHours: 48, trackingUrl: createShopTrackingUrl(order.id) },
              idempotencyKey: `collection-reminder:shop:48h:${order.id}:${order.ready_for_collection_at}`,
            });
            if (sent.sent) {
              const { error } = await supabaseAdmin.from("orders").update({ collection_reminder_48h_sent_at: new Date().toISOString() } as never)
                .eq("id", order.id).eq("status", "ready_for_collection").is("collection_reminder_48h_sent_at", null);
              if (error) throw error;
              summary.shop48hSent++;
            } else summary.skipped++;
          } catch (error) {
            summary.failed++;
            console.error("[COLLECTION REMINDER] Second shop reminder failed", { orderId: order.id, message: error instanceof Error ? error.message : "Unknown error" });
          }
        }

        const { data: print48hOrders, error: print48hError } = await supabaseAdmin.from("enquiries")
          .select("id,name,email,service,print_reference,ready_for_collection_at")
          .eq("kind", "print_order").eq("print_status", "ready_for_collection")
          .lte("ready_for_collection_at", cutoff48h).lte("collection_reminder_sent_at", cutoff24h)
          .is("collection_reminder_48h_sent_at", null).limit(100);
        if (print48hError) throw new Error("Could not load second print collection reminders.");
        for (const order of print48hOrders ?? []) {
          if (!order.email) { summary.skipped++; continue; }
          try {
            const sent = await sendTemplateEmail("collection_reminder", order.email, {
              templateData: { name: order.name, reference: order.print_reference || order.id.slice(0, 8).toUpperCase(), kind: "print job", service: order.service, reminderHours: 48, trackingUrl: "tracking_token_hash" in order && order.tracking_token_hash === createHash("sha256").update(createOrderTrackingToken(order.id, "print")).digest("hex") ? createPrintTrackingUrl(order.id) : null },
              idempotencyKey: `collection-reminder:print:48h:${order.id}:${order.ready_for_collection_at}`,
            });
            if (sent.sent) {
              const { error } = await supabaseAdmin.from("enquiries").update({ collection_reminder_48h_sent_at: new Date().toISOString() } as never)
                .eq("id", order.id).eq("print_status", "ready_for_collection").is("collection_reminder_48h_sent_at", null);
              if (error) throw error;
              summary.print48hSent++;
            } else summary.skipped++;
          } catch (error) {
            summary.failed++;
            console.error("[COLLECTION REMINDER] Second print reminder failed", { orderId: order.id, message: error instanceof Error ? error.message : "Unknown error" });
          }
        }

        return Response.json({ success: true, ...summary });
      },
    },
  },
});
