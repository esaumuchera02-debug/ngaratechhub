import { createFileRoute } from "@tanstack/react-router";
import type { Json } from "@/integrations/supabase/types";
import { callbackOutcome, mpesaCallbackSchema, validateSuccessfulCallback } from "@/lib/mpesa";

function callbackResponse(resultCode: number, resultDesc: string, status = 200) {
  return Response.json({ ResultCode: resultCode, ResultDesc: resultDesc }, { status });
}

async function sendConfirmedPaymentReceipt(supabaseAdmin: any, payment: {
  id: string; order_id: string; amount_kes: number; mpesa_receipt_number?: string | null; transaction_date?: string | null
}) {
  try {
    const { data: order, error } = await supabaseAdmin.from("orders")
      .select("id,customer_name,customer_email,customer_phone,amount_kes,items,fulfilment_method,delivery_address,delivery_fee_kes,discount_kes").eq("id", payment.order_id).maybeSingle();
    if (error) throw new Error("Could not load order details for receipt.");
    if (!order?.customer_email || !payment.mpesa_receipt_number) return;
    const [{ sendTemplateEmail }, { createDocumentUrl }] = await Promise.all([\n      import("@/lib/email-templates/send-email"),\n      import("@/lib/documents/order-pdf.server"),\n    ]);
    await sendTemplateEmail("payment_receipt", order.customer_email, {
      templateData: {
        name: order.customer_name,
        orderId: order.id,
        amountKes: payment.amount_kes,
        receiptNumber: payment.mpesa_receipt_number,\n        receiptPdfUrl: createDocumentUrl({ type: "receipt", orderId: order.id, paymentId: payment.id }),
        transactionDate: payment.transaction_date,
        phone: order.customer_phone,
        email: order.customer_email,
        items: Array.isArray(order.items) ? order.items : [],
        fulfilmentMethod: order.fulfilment_method,
        deliveryAddress: order.delivery_address,
        deliveryFeeKes: Number(order.delivery_fee_kes ?? 0),
        discountKes: Number(order.discount_kes ?? 0),
      },
      idempotencyKey: `payment-receipt:${payment.id}`,
    });
  } catch (error) {
    console.error("[EMAIL] Payment receipt failed", {
      paymentId: payment.id,
      message: error instanceof Error ? error.message : "Unknown error",
    });
    // Ask Safaricom to retry the callback; the payment update is idempotent and the receipt uses a stable send key.
    throw error;
  }
}

export const Route = createFileRoute("/api/public/mpesa/callback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        let input: unknown;
        try {
          input = await request.json();
        } catch {
          return callbackResponse(1, "Invalid JSON payload", 400);
        }
        const parsed = mpesaCallbackSchema.safeParse(input);
        if (!parsed.success) return callbackResponse(1, "Invalid callback payload", 400);

        const payload = parsed.data;
        const callback = payload.Body.stkCallback;
        const callbackPayload = payload as unknown as Json;
        const now = new Date().toISOString();

        try {
          const [{ supabaseAdmin }, { verifySuccessfulStkPayment }] = await Promise.all([
            import("@/integrations/supabase/client.server"),
            import("@/lib/mpesa.server"),
          ]);
          const { data: payment, error } = await supabaseAdmin.from("mpesa_payments")
            .select("id,order_id,amount_kes,phone_number,status,merchant_request_id,mpesa_receipt_number,transaction_date")
            .eq("checkout_request_id", callback.CheckoutRequestID).maybeSingle();
          if (error) throw new Error("Could not read the M-PESA payment record.");
          // Unknown callbacks are acknowledged so Safaricom does not retry them forever.
          if (!payment) return callbackResponse(0, "Accepted");

          // A success record was already verified. Only repair a missing paid-order update on retry.
          if (payment.status === "success") {
            const { error: orderError } = await supabaseAdmin.from("orders")
              .update({ status: "paid", paid_at: now }).eq("id", payment.order_id);
            if (orderError) throw new Error("Could not restore the paid order status.");
            await sendConfirmedPaymentReceipt(supabaseAdmin, payment);
            return callbackResponse(0, "Accepted");
          }

          const outcome = callbackOutcome(callback.ResultCode);
          if (outcome === "success") {
            let details: ReturnType<typeof validateSuccessfulCallback>;
            try {
              details = validateSuccessfulCallback(callback, {
                amountKes: payment.amount_kes,
                phone: payment.phone_number,
                merchantRequestId: payment.merchant_request_id,
              });
            } catch {
              const { error: paymentError } = await supabaseAdmin.from("mpesa_payments").update({
                status: "failed",
                result_code: callback.ResultCode,
                result_description: "Payment details did not match the order.",
                callback_payload: callbackPayload,
                updated_at: now,
              }).eq("id", payment.id);
              if (paymentError) throw new Error("Could not record the mismatched callback.");
              const { error: orderError } = await supabaseAdmin.from("orders")
                .update({ status: "payment_failed" }).eq("id", payment.order_id).neq("status", "paid");
              if (orderError) throw new Error("Could not update the mismatched order.");
              return callbackResponse(0, "Accepted");
            }

            // Public callbacks are not signed. Daraja must independently confirm this CheckoutRequestID.
            await verifySuccessfulStkPayment(callback.CheckoutRequestID);
            const { error: paymentError } = await supabaseAdmin.from("mpesa_payments").update({
              status: "success",
              result_code: callback.ResultCode,
              result_description: callback.ResultDesc ?? "Success",
              mpesa_receipt_number: details.receipt,
              transaction_date: details.transactionDate,
              callback_payload: callbackPayload,
              updated_at: now,
            }).eq("id", payment.id);
            if (paymentError) throw new Error("Could not record the verified payment.");
            const { error: orderError } = await supabaseAdmin.from("orders")
              .update({ status: "paid", paid_at: now }).eq("id", payment.order_id);
            if (orderError) throw new Error("Could not mark the verified order as paid.");
            await sendConfirmedPaymentReceipt(supabaseAdmin, {
              ...payment,
              mpesa_receipt_number: details.receipt,
              transaction_date: details.transactionDate,
            });
          } else {
            const { error: paymentError } = await supabaseAdmin.from("mpesa_payments").update({
              status: "failed",
              result_code: callback.ResultCode,
              result_description: callback.ResultDesc ?? (outcome === "cancelled" ? "Cancelled by customer" : "Payment failed"),
              callback_payload: callbackPayload,
              updated_at: now,
            }).eq("id", payment.id);
            if (paymentError) throw new Error("Could not record the unsuccessful payment.");
            const { error: orderError } = await supabaseAdmin.from("orders")
              .update({ status: outcome === "cancelled" ? "cancelled" : "payment_failed" })
              .eq("id", payment.order_id).neq("status", "paid");
            if (orderError) throw new Error("Could not update the unsuccessful order.");
          }
          return callbackResponse(0, "Accepted");
        } catch (error) {
          // A 500 asks Safaricom to retry; no raw provider details or customer data are returned.
          if (error instanceof Error && error.name === "DarajaPaymentPendingError") {
            console.warn("[M-PESA] Successful callback is awaiting Daraja confirmation; requesting callback retry.");
          } else {
            console.error("[M-PESA] Callback processing failed", {
              environment: process.env["MPESA_ENV"] ?? "unset",
              message: error instanceof Error ? error.message : "Unknown error",
            });
          }
          return callbackResponse(1, "Callback processing error", 500);
        }
      },
    },
  },
});
