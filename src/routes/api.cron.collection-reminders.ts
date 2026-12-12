import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/cron/collection-reminders")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expected = process.env["COLLECTION_REMINDER_CRON_SECRET"];
        const supplied = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
        if (!expected || !supplied || supplied !== expected) {
          return Response.json({ error: "Unauthorized" }, { status: 401 });
        }
        const [{ supabaseAdmin }, { sendTemplateEmail }] = await Promise.all([
          import("@/integrations/supabase/client.server"),
          import("@/lib/email-templates/send-email"),
        ]);
        const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
        const summary = { shopSent: 0, printSent: 0, skipped: 0, failed: 0 };
        const { data: shopOrders, error: shopError } = await supabaseAdmin.from("orders")
          .select("id,customer_name,customer_email,ready_for_collection_at")
          .eq("status", "ready_for_collection").neq("fulfilment_method", "delivery")
          .lte("ready_for_collection_at", cutoff).is("collection_reminder_sent_at", null).limit(100);
        if (shopError) throw new Error("Could not load shop collection reminders.");
        for (const order of shopOrders ?? []) {
          if (!order.customer_email) { summary.skipped++; continue; }
          try {
            const sent = await sendTemplateEmail("collection_reminder", order.customer_email, {
              templateData: { name: order.customer_name, reference: order.id.slice(0, 8).toUpperCase(), kind: "shop order" },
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
          .select("id,name,email,service,print_reference,ready_for_collection_at")
          .eq("kind", "print_order").eq("print_status", "ready_for_collection")
          .lte("ready_for_collection_at", cutoff).is("collection_reminder_sent_at", null).limit(100);
        if (printError) throw new Error("Could not load print collection reminders.");
        for (const order of printOrders ?? []) {
          if (!order.email) { summary.skipped++; continue; }
          try {
            const sent = await sendTemplateEmail("collection_reminder", order.email, {
              templateData: { name: order.name, reference: order.print_reference || order.id.slice(0, 8).toUpperCase(), kind: "print job", service: order.service },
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
        return Response.json({ success: true, ...summary });
      },
    },
  },
});
