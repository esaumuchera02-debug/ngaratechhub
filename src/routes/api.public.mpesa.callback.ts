import { createFileRoute } from "@tanstack/react-router";
import { timingSafeEqual } from "node:crypto";
import type { Json } from "@/integrations/supabase/types";
import { callbackOutcome, mpesaCallbackSchema, validateSuccessfulCallback } from "@/lib/mpesa";
import { createShopTrackingUrl } from "@/lib/order-tracking";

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
    const isWalkIn = Array.isArray(order.items) && order.items.some((item: any) => String(item?.sale_type ?? "").startsWith("walk_in"));
    let splitAllocations: any[] = [];
    if (isWalkIn) {
      const { data, error: allocationError } = await (supabaseAdmin as any).from("walk_in_payment_allocations")
        .select("payment_method,amount_kes,payment_reference,status").eq("order_id", payment.order_id).order("created_at", { ascending: true });
      if (allocationError) throw new Error("Could not load split payment allocations for receipt.");
      splitAllocations = data ?? [];
    }
    const isSplit = splitAllocations.length > 0;
    const [{ sendTemplateEmail }, { createDocumentUrl }] = await Promise.all([
      import("@/lib/email-templates/send-email"),
      import("@/lib/documents/order-pdf.server"),
    ]);
    await sendTemplateEmail("payment_receipt", order.customer_email, {
      templateData: {
        name: order.customer_name,
        orderId: order.id,
        amountKes: isSplit ? Number(order.amount_kes) : payment.amount_kes,
        paymentMethod: isSplit ? "split" : "mpesa",
        paymentAllocations: isSplit ? splitAllocations : undefined,
        receiptNumber: payment.mpesa_receipt_number,
        receiptPdfUrl: createDocumentUrl({ type: "receipt", orderId: order.id, paymentId: payment.id }),
        trackingUrl: createShopTrackingUrl(order.id),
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

async function confirmOrderPayment(supabaseAdmin: any, args: {
  p_order_id: string; p_payment_id: string; p_receipt: string | null;
  p_transaction_date: string | null; p_result_code: number; p_result_description: string;
}) {
  const { data: order, error: orderError } = await supabaseAdmin.from("orders").select("items").eq("id", args.p_order_id).maybeSingle();
  if (orderError || !order) throw new Error("Could not inspect the order before confirming payment.");
  const isWalkIn = Array.isArray(order.items) && order.items.some((item: any) => String(item?.sale_type ?? "").startsWith("walk_in"));
  if (isWalkIn) {
    const { data: splitAllocation, error: allocationError } = await (supabaseAdmin as any).from("walk_in_payment_allocations")
      .select("id").eq("order_id", args.p_order_id).eq("payment_method", "mpesa").maybeSingle();
    if (allocationError) throw new Error("Could not inspect walk-in payment allocations.");
    if (splitAllocation) return supabaseAdmin.rpc("confirm_walk_in_split_payment", args);
  }
  return supabaseAdmin.rpc("confirm_mpesa_order_payment", args);
}

export const Route = createFileRoute("/api/public/mpesa/callback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const expectedToken = process.env["MPESA_CALLBACK_SECRET"] ?? "";
        const suppliedToken = new URL(request.url).searchParams.get("token") ?? "";
        const expectedBytes = Buffer.from(expectedToken);
        const suppliedBytes = Buffer.from(suppliedToken);
        if (!expectedToken || !suppliedToken || expectedBytes.length !== suppliedBytes.length || !timingSafeEqual(expectedBytes, suppliedBytes)) {
          return callbackResponse(1, "Unauthorized callback", 401);
        }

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
          const [{ supabaseAdmin }, { verifyStkCallback }] = await Promise.all([
            import("@/integrations/supabase/client.server"),
            import("@/lib/mpesa.server"),
          ]);
          const { data: paymentData, error } = await supabaseAdmin.from("mpesa_payments")
            .select("id,order_id,amount_kes,phone_number,status,merchant_request_id,mpesa_receipt_number,transaction_date")
            .eq("checkout_request_id", callback.CheckoutRequestID).maybeSingle();
          if (error) throw new Error("Could not read the M-PESA payment record.");
          let payment = paymentData;
          // Unknown callbacks are acknowledged so Safaricom does not retry them forever.
          if (!payment) return callbackResponse(0, "Accepted");

          const { data: currentOrderData, error: currentOrderError } = await supabaseAdmin.from("orders")
            .select("status").eq("id", payment.order_id).maybeSingle();
          if (currentOrderError || !currentOrderData) throw new Error("Could not read the order state.");
          let currentOrder = currentOrderData;

          // Safaricom's cancellation callback (1032) is itself the terminal negative outcome.
          // Do not block recording it on an STK query that may continue reporting "processing".
          // This branch can only fail a still-pending payment; it can never mark an order paid
          // or downgrade a payment that has already been confirmed.
          if (
            callbackOutcome(callback.ResultCode) === "cancelled" &&
            ["initiated", "pending"].includes(payment.status) &&
            currentOrder.status === "pending_payment"
          ) {
            const { data: cancelledPayment, error: cancellationError } = await supabaseAdmin.from("mpesa_payments").update({
              status: "failed",
              result_code: callback.ResultCode,
              result_description: "Cancelled by customer (Safaricom result code 1032).",
              callback_payload: callbackPayload,
              updated_at: now,
            }).eq("id", payment.id).in("status", ["initiated", "pending"])
              .select("id").maybeSingle();
            if (cancellationError) throw new Error("Could not record the customer-cancelled M-PESA prompt.");
            if (cancelledPayment) {
              const { error: orderUpdateError } = await supabaseAdmin.from("orders").update({ status: "payment_failed" })
                .eq("id", payment.order_id).eq("status", "pending_payment");
              if (orderUpdateError) throw new Error("Could not update the cancelled counter order.");
            }
            return callbackResponse(0, "Accepted");
          }

          // Even an already-successful payment must be confirmed with Daraja before this
          // public request can trigger a customer receipt email.
          await verifyStkCallback(callback.CheckoutRequestID, callback.ResultCode);

          // A late, independently Daraja-verified success may recover a counter payment
          // that the 60-second query timeout previously marked failed. Match the original
          // checkout request, amount, phone and merchant request before reopening it.
          if (
            payment.status === "failed" &&
            currentOrder.status === "payment_failed" &&
            callbackOutcome(callback.ResultCode) === "success"
          ) {
            validateSuccessfulCallback(callback, {
              amountKes: payment.amount_kes,
              phone: payment.phone_number,
              merchantRequestId: payment.merchant_request_id,
            });
            const { data: reopenedPayment, error: reopenPaymentError } = await supabaseAdmin.from("mpesa_payments")
              .update({
                status: "pending",
                result_code: null,
                result_description: "Late Safaricom success callback verified; reconciling payment.",
                updated_at: now,
              })
              .eq("id", payment.id).eq("status", "failed")
              .select("id").maybeSingle();
            if (reopenPaymentError) throw new Error("Could not reopen the late-confirmed payment.");
            if (reopenedPayment) {
              const { data: reopenedOrder, error: reopenOrderError } = await supabaseAdmin.from("orders")
                .update({ status: "pending_payment" })
                .eq("id", payment.order_id).eq("status", "payment_failed")
                .select("id,status").maybeSingle();
              if (reopenOrderError || !reopenedOrder) throw new Error("Could not reopen the late-confirmed order.");
              payment = { ...payment, status: "pending" };
              currentOrder = { ...currentOrder, status: "pending_payment" };
            }
            // If another callback already won the race, the ordinary idempotent branch below
            // will acknowledge it after re-reading the authoritative payment/order state.
          }

          // A verified success callback may only complete an order that is still awaiting payment.
          // Duplicate callbacks must never resurrect cancelled, refunded or otherwise closed orders.
          if (payment.status === "success") {
            let receiptPayment = payment;
            // A status query can confirm payment before the asynchronous callback arrives.
            // In that case the payment row may be successful without callback metadata.
            // Recover the receipt from this independently verified successful callback.
            if (!payment.mpesa_receipt_number && callbackOutcome(callback.ResultCode) === "success") {
              const details = validateSuccessfulCallback(callback, {
                amountKes: payment.amount_kes,
                phone: payment.phone_number,
                merchantRequestId: payment.merchant_request_id,
              });
              const { data: enrichedPayment, error: enrichmentError } = await supabaseAdmin.from("mpesa_payments")
                .update({
                  mpesa_receipt_number: details.receipt,
                  transaction_date: details.transactionDate,
                  result_code: callback.ResultCode,
                  result_description: callback.ResultDesc ?? "Success",
                  callback_payload: callbackPayload,
                  updated_at: now,
                })
                .eq("id", payment.id).eq("status", "success").is("mpesa_receipt_number", null)
                .select("id,order_id,amount_kes,mpesa_receipt_number,transaction_date").maybeSingle();
              if (enrichmentError) throw new Error("Could not save the confirmed M-PESA receipt details.");
              if (enrichedPayment) {
                receiptPayment = { ...payment, ...enrichedPayment };
              } else {
                const { data: latestPayment, error: latestPaymentError } = await supabaseAdmin.from("mpesa_payments")
                  .select("id,order_id,amount_kes,mpesa_receipt_number,transaction_date")
                  .eq("id", payment.id).maybeSingle();
                if (latestPaymentError || !latestPayment) throw new Error("Could not reload the confirmed payment details.");
                receiptPayment = { ...payment, ...latestPayment };
              }
            }
            let orderIsPaid = currentOrder.status === "paid";
            if (currentOrder.status === "pending_payment") {
              const { data: confirmed, error: confirmationError } = await confirmOrderPayment(supabaseAdmin, {
                p_order_id: payment.order_id,
                p_payment_id: payment.id,
                p_receipt: receiptPayment.mpesa_receipt_number,
                p_transaction_date: receiptPayment.transaction_date,
                p_result_code: callback.ResultCode,
                p_result_description: callback.ResultDesc ?? "M-PESA payment confirmed",
              });
              if (confirmationError) throw new Error("Could not complete the pending order.");
              orderIsPaid = confirmed === true;
            }
            if (orderIsPaid && receiptPayment.mpesa_receipt_number) await sendConfirmedPaymentReceipt(supabaseAdmin, receiptPayment);
            return callbackResponse(0, "Accepted");
          }

          // The provider verification above also covers failed and cancelled outcomes.
          if (!["initiated", "pending"].includes(payment.status) || currentOrder.status !== "pending_payment") {
            return callbackResponse(0, "Accepted");
          }

          const outcome = callbackOutcome(callback.ResultCode);
          if (outcome === "success") {
            if (payment.status !== "pending" || currentOrder.status !== "pending_payment") {
              return callbackResponse(0, "Accepted");
            }
            let details: ReturnType<typeof validateSuccessfulCallback>;
            try {
              details = validateSuccessfulCallback(callback, {
                amountKes: payment.amount_kes,
                phone: payment.phone_number,
                merchantRequestId: payment.merchant_request_id,
              });
            } catch {
              // Do not let a forged callback with altered amount/phone details mark a genuine
              // payment as failed. Return 500 so Daraja retries; status polling can also repair it.
              throw new Error("Daraja callback details did not match the stored payment.");
            }
            const { error: paymentError } = await supabaseAdmin.from("mpesa_payments").update({
              status: "success",
              result_code: callback.ResultCode,
              result_description: callback.ResultDesc ?? "Success",
              mpesa_receipt_number: details.receipt,
              transaction_date: details.transactionDate,
              callback_payload: callbackPayload,
              updated_at: now,
            }).eq("id", payment.id).in("status", ["initiated", "pending"]);
            if (paymentError) throw new Error("Could not record the verified payment.");
            const { data: confirmed, error: confirmationError } = await confirmOrderPayment(supabaseAdmin, {
              p_order_id: payment.order_id,
              p_payment_id: payment.id,
              p_receipt: details.receipt,
              p_transaction_date: details.transactionDate,
              p_result_code: callback.ResultCode,
              p_result_description: callback.ResultDesc ?? "M-PESA payment confirmed",
            });
            if (confirmationError) throw new Error("Could not mark the verified order as paid.");
            if (confirmed !== true) return callbackResponse(0, "Accepted");
            await sendConfirmedPaymentReceipt(supabaseAdmin, {
              ...payment,
              mpesa_receipt_number: details.receipt,
              transaction_date: details.transactionDate,
            });
          } else {
            const { error: paymentError } = await supabaseAdmin.from("mpesa_payments").update({
              status: "failed",
              result_code: callback.ResultCode,
              result_description: outcome === "cancelled"
                ? "Cancelled by customer (Safaricom result code 1032)."
                : callback.ResultDesc ?? "Payment failed",
              callback_payload: callbackPayload,
              updated_at: now,
            }).eq("id", payment.id).eq("status", "pending");
            if (paymentError) throw new Error("Could not record the unsuccessful payment.");
            const { error: orderError } = await supabaseAdmin.from("orders")
              .update({ status: outcome === "cancelled" ? "cancelled" : "payment_failed" })
              .eq("id", payment.order_id).eq("status", "pending_payment");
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
