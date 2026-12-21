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
            .select("id,customer_name,customer_email,customer_phone,amount_kes,items,fulfilment_method,delivery_method,parcel_destination,parcel_service,delivery_address,delivery_zone,delivery_distance_km,delivery_fee_kes,discount_kes,online_printing_discount_kes,created_at,status,paid_at,payment_method,payment_reference,company_name,kra_pin,billing_contact_person,billing_email,billing_address")
            .eq("id", claims.orderId).maybeSingle();
          if (error || !order) return new Response("Document not found.", { status: 404 });

          let payment: { amount_kes: number; mpesa_receipt_number?: string | null; transaction_date?: string | null; payment_method?: string | null; payment_reference?: string | null } | undefined;
          if (claims.type === "invoice" && (order.status === "paid" || Boolean(order.paid_at))) {
            if (order.payment_method === "cash" || order.payment_method === "direct_till") {
              payment = { amount_kes: Number(order.amount_kes), payment_method: order.payment_method, payment_reference: order.payment_reference, transaction_date: order.paid_at };
            } else if (order.payment_method === "split") {
              const [{ data: latestPayment }, { data: allocations }] = await Promise.all([
                supabaseAdmin.from("mpesa_payments").select("amount_kes,mpesa_receipt_number,transaction_date").eq("order_id", claims.orderId).eq("status", "success").order("transaction_date", { ascending: false }).limit(1).maybeSingle(),
                (supabaseAdmin as any).from("walk_in_payment_allocations").select("payment_method,amount_kes,payment_reference,status").eq("order_id", claims.orderId).order("created_at", { ascending: true }),
              ]);
              payment = { amount_kes: Number(order.amount_kes), payment_method: "split", mpesa_receipt_number: latestPayment?.mpesa_receipt_number, transaction_date: latestPayment?.transaction_date, allocations: allocations ?? [] } as any;
            } else {
              const { data: latestPayment, error: invoicePaymentError } = await supabaseAdmin.from("mpesa_payments")
                .select("amount_kes,mpesa_receipt_number,transaction_date")
                .eq("order_id", claims.orderId).eq("status", "success")
                .order("transaction_date", { ascending: false }).limit(1).maybeSingle();
              if (!invoicePaymentError && latestPayment) payment = { ...latestPayment, payment_method: "mpesa" };
              else payment = { amount_kes: Number(order.amount_kes), payment_method: order.payment_method, payment_reference: order.payment_reference, transaction_date: order.paid_at };
            }
          }
          if (claims.type === "receipt") {
            if (claims.paymentId) {
              const { data, error: paymentError } = await supabaseAdmin.from("mpesa_payments")
                .select("id,order_id,status,amount_kes,mpesa_receipt_number,transaction_date")
                .eq("id", claims.paymentId).eq("order_id", claims.orderId).eq("status", "success").maybeSingle();
              if (paymentError || !data?.mpesa_receipt_number) return new Response("The M-PESA receipt is not available until payment is verified.", { status: 404 });
              if (order.payment_method === "split") {
                const { data: allocations, error: allocationError } = await (supabaseAdmin as any).from("walk_in_payment_allocations")
                  .select("payment_method,amount_kes,payment_reference,status").eq("order_id", claims.orderId).order("created_at", { ascending: true });
                if (allocationError) return new Response("Payment allocation details are not available.", { status: 503 });
                payment = { ...data, amount_kes: Number(order.amount_kes), payment_method: "split", allocations: allocations ?? [] } as any;
              } else {
                payment = { ...data, payment_method: "mpesa" };
              }
            } else {
              if (!order.paid_at || !["cash", "direct_till"].includes(String(order.payment_method))) {
                return new Response("The counter receipt is not available until payment is recorded.", { status: 404 });
              }
              payment = { amount_kes: Number(order.amount_kes), payment_method: order.payment_method, payment_reference: order.payment_reference };
            }
          }

          let loyalty: { pointsEarned: number; pointsRedeemed: number; previousBalance: number; newBalance: number } | undefined;
          if (claims.type === "receipt" && order.customer_email) {
            const email = String(order.customer_email).trim().toLowerCase();
            const { data: ledger, error: ledgerError } = await supabaseAdmin.from("loyalty_points_ledger")
              .select("order_id,points,reason").eq("customer_email", email).limit(10000);
            if (ledgerError) {
              console.warn("[DOCUMENTS] Loyalty balance unavailable for receipt", { orderId: order.id, code: ledgerError.code });
            } else {
              const entries = ledger ?? [];
              const orderEntries = entries.filter((entry) => entry.order_id === order.id);
              const pointsEarned = orderEntries.filter((entry) => entry.reason === "paid_order_earn" && Number(entry.points) > 0).reduce((sum, entry) => sum + Number(entry.points), 0);
              const pointsRedeemed = Math.abs(orderEntries.filter((entry) => entry.reason === "checkout_redeem" && Number(entry.points) < 0).reduce((sum, entry) => sum + Number(entry.points), 0));
              const newBalance = Math.max(0, entries.reduce((sum, entry) => sum + Number(entry.points ?? 0), 0));
              const orderNet = orderEntries.reduce((sum, entry) => sum + Number(entry.points ?? 0), 0);
              loyalty = { pointsEarned, pointsRedeemed, previousBalance: Math.max(0, newBalance - orderNet), newBalance };
            }
          }

          const pdfOrder = {
            ...order,
            items: (Array.isArray(order.items) ? order.items : []) as Array<{ name: string; quantity: number; unit_price_kes: number; phone_model?: string; colour?: string; sale_type?: string }>,
          };
          const bytes = createOrderPdf(pdfOrder, claims.type, payment, claims.paper ?? "a4", loyalty);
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
