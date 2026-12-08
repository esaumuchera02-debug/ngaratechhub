import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const EMPTY_INPUT = z.object({});

export const getCustomerPortalData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => EMPTY_INPUT.parse(input))
  .handler(async ({ context }) => {
    const { data: authResult, error: authError } = await context.supabase.auth.getUser();
    const user = authResult?.user;
    const email = user?.email?.trim().toLowerCase();
    if (authError || !user || !email || !user.email_confirmed_at) {
      throw new Error("Please verify your email address before opening your orders.");
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const paidStatuses = ["paid", "processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed", "cancelled"];
    const [{ data: shopOrders, error: shopError }, { data: printOrders, error: printError }] = await Promise.all([
      supabaseAdmin.from("orders")
        .select("id,customer_name,status,amount_kes,items,fulfilment_method,delivery_address,created_at,paid_at")
        .eq("customer_email", email)
        .in("status", paidStatuses)
        .order("created_at", { ascending: false })
        .limit(50),
      supabaseAdmin.from("enquiries")
        .select("id,name,service,message,attachments,print_reference,print_status,quote_kes,deposit_kes,created_at,print_updated_at")
        .eq("kind", "print_order")
        .ilike("email", email)
        .order("created_at", { ascending: false })
        .limit(50),
    ]);
    if (shopError || printError) {
      console.error("[CUSTOMER PORTAL] Order lookup failed", { shopCode: shopError?.code, printCode: printError?.code });
      throw new Error("We couldn't load your orders right now. Please try again.");
    }

    const orders = await Promise.all((shopOrders ?? []).map(async (order) => {
      const { createDocumentUrl } = await import("@/lib/documents/order-pdf.server");
      return {
        id: order.id,
        reference: order.id.slice(0, 8).toUpperCase(),
        status: order.status,
        amountKes: order.amount_kes,
        items: Array.isArray(order.items) ? order.items : [],
        fulfilmentMethod: order.fulfilment_method,
        deliveryAddress: order.delivery_address,
        createdAt: order.created_at,
        paidAt: order.paid_at,
        invoiceUrl: createDocumentUrl({ type: "invoice", orderId: order.id }),
      };
    }));

    const jobs = await Promise.all((printOrders ?? []).map(async (job) => {
      const rawAttachments = Array.isArray(job.attachments) ? job.attachments as Array<{path?: string;name?: string;size?: number;type?: string}> : [];
      const attachments = await Promise.all(rawAttachments.slice(0, 5).map(async (file) => {
        if (!file.path || !file.path.startsWith("incoming/") || file.path.split("/").length !== 3) return null;
        const { data } = await supabaseAdmin.storage.from("print-order-files").createSignedUrl(file.path, 5 * 60);
        if (!data?.signedUrl) return null;
        return { name: file.name || "Artwork file", size: file.size ?? null, url: data.signedUrl };
      }));
      return {
        id: job.id,
        reference: job.print_reference,
        service: job.service,
        details: job.message,
        status: job.print_status || "received",
        quoteKes: job.quote_kes,
        depositKes: job.deposit_kes,
        createdAt: job.created_at,
        updatedAt: job.print_updated_at,
        attachments: attachments.filter((file): file is NonNullable<typeof file> => Boolean(file)),
      };
    }));

    return { email, orders, printJobs: jobs };
  });
