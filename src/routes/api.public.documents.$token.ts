import { createFileRoute } from "@tanstack/react-router";
import { createOrderPdf, verifyDocumentToken } from "@/lib/documents/order-pdf.server";

export const Route = createFileRoute("/api/public/documents/$token")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const claims = verifyDocumentToken(params.token);
        if (!claims) return new Response("This document link is invalid or has expired.", { status: 404 });
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: order, error } = await supabaseAdmin.from("orders")
            .select("id,customer_name,customer_email,customer_phone,amount_kes,items,fulfilment_method,delivery_address,delivery_fee_kes,discount_kes,created_at,status,payment_method,payment_reference,company_name,kra_pin,billing_contact_person,billing_email,billing_address")
            .eq("id", claims.orderId).maybeSingle();
          if (error || !order) return new Response("Document not found.", { status: 404 });

          let payment: { amount_kes: number; mpesa_receipt_number?: string | null; transaction_date?: string | null; payment_method?: string | null; payment_reference?: string | null } | undefined;
          if (claims.type === "receipt") {
            if (claims.paymentId) {
              const { data, error: paymentError } = await supabaseAdmin.from("mpesa_payments")
                .select("id,order_id,status,amount_kes,mpesa_receipt_number,transaction_date")
                .eq("id", claims.paymentId).eq("order_id", claims.orderId).eq("status", "success").maybeSingle();
              if (paymentError || !data?.mpesa_receipt_number) return new Response("The M-PESA receipt is not available until payment is verified.", { status: 404 });
              payment = { ...data, payment_method: "mpesa" };
            } else {
              if (order.status !== "paid" || !["cash", "direct_till"].includes(String(order.payment_method))) {
                return new Response("The counter receipt is not available until payment is recorded.", { status: 404 });
              }
              payment = { amount_kes: Number(order.amount_kes), payment_method: order.payment_method, payment_reference: order.payment_reference };
            }
          }

          const pdfOrder = {
            ...order,
            items: (Array.isArray(order.items) ? order.items : []) as Array<{ name: string; quantity: number; unit_price_kes: number; phone_model?: string; colour?: string; sale_type?: string }>,
          };
          const bytes = createOrderPdf(pdfOrder, claims.type, payment, claims.paper ?? "a4");
          const reference = order.id.slice(0, 8).toUpperCase();
          const filename = `Ngara-Tech-Hub-${claims.type}-${reference}${claims.paper === "thermal" ? "-80mm" : ""}.pdf`;
          return new Response(bytes, {
            status: 200,
            headers: {
              "Content-Type": "application/pdf",
              "Content-Disposition": `${claims.type === "receipt" ? "inline" : "attachment"}; filename="${filename}"`,
              "Cache-Control": "private, no-store, max-age=0",
              "X-Content-Type-Options": "nosniff",
            },
          });
        } catch (error) {
          console.error("[DOCUMENTS] PDF generation failed", {
            type: claims.type,
            orderId: claims.orderId,
            message: error instanceof Error ? error.message : "Unknown error",
          });
          return new Response("We could not generate this document. Please contact Ngara Tech Hub.", { status: 500 });
        }
      },
    },
  },
});
