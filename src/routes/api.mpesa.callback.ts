import { createFileRoute } from "@tanstack/react-router";

type MpesaCallback = {
  Body?: {
    stkCallback?: {
      MerchantRequestID?: string;
      CheckoutRequestID?: string;
      ResultCode?: number;
      ResultDesc?: string;
      CallbackMetadata?: { Item?: Array<{ Name?: string; Value?: string | number }> };
    };
  };
};

export const Route = createFileRoute("/api/mpesa/callback")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const payload = await request.json() as MpesaCallback;
          const callback = payload.Body?.stkCallback;
          if (!callback?.CheckoutRequestID || typeof callback.ResultCode !== "number") {
            return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Invalid callback payload" }), { status: 400, headers: { "Content-Type": "application/json" } });
          }
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: payment, error } = await supabaseAdmin.from("mpesa_payments")
            .select("id,order_id,amount_kes,phone_number,status")
            .eq("checkout_request_id", callback.CheckoutRequestID).maybeSingle();
          if (error || !payment) {
            console.error("M-PESA callback did not match a payment", callback.CheckoutRequestID);
            return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), { status: 200, headers: { "Content-Type": "application/json" } });
          }
          // Safaricom may retry callbacks. Never downgrade a completed payment.
          if (payment.status === "success") {
            return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), { status: 200, headers: { "Content-Type": "application/json" } });
          }
          const metadata = callback.CallbackMetadata?.Item ?? [];
          const value = (name: string) => metadata.find((item) => item.Name === name)?.Value;
          if (callback.ResultCode === 0) {
            const paidAmount = Number(value("Amount"));
            const receipt = value("MpesaReceiptNumber");
            const paidPhone = String(value("PhoneNumber") ?? "");
            if (paidAmount !== payment.amount_kes || paidPhone !== payment.phone_number || typeof receipt !== "string" || !receipt) {
              await supabaseAdmin.from("mpesa_payments").update({
                status: "failed", result_code: callback.ResultCode, result_description: "Payment details did not match the order.", callback_payload: payload,
              }).eq("id", payment.id);
              return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), { status: 200, headers: { "Content-Type": "application/json" } });
            }
            await supabaseAdmin.from("mpesa_payments").update({
              status: "success", result_code: callback.ResultCode, result_description: callback.ResultDesc ?? "Success",
              mpesa_receipt_number: receipt, transaction_date: String(value("TransactionDate") ?? ""),
              callback_payload: payload, updated_at: new Date().toISOString(),
            }).eq("id", payment.id);
            await supabaseAdmin.from("orders").update({ status: "paid", paid_at: new Date().toISOString() }).eq("id", payment.order_id);
          } else {
            await supabaseAdmin.from("mpesa_payments").update({
              status: "failed", result_code: callback.ResultCode, result_description: callback.ResultDesc ?? "Payment failed",
              callback_payload: payload, updated_at: new Date().toISOString(),
            }).eq("id", payment.id);
            await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", payment.order_id);
          }
          return new Response(JSON.stringify({ ResultCode: 0, ResultDesc: "Accepted" }), { status: 200, headers: { "Content-Type": "application/json" } });
        } catch (error) {
          console.error("M-PESA callback processing failed", error);
          return new Response(JSON.stringify({ ResultCode: 1, ResultDesc: "Callback processing error" }), { status: 500, headers: { "Content-Type": "application/json" } });
        }
      },
    },
  },
});
