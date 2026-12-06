import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { normalizeKenyanPhone } from "./mpesa";

const checkoutInput = z.object({
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().trim().email().max(255).optional().or(z.literal("")),
  phone: z.string().trim().min(10).max(16),
  items: z.array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(50) })).min(1).max(30),
});

export const initiateMpesaCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => checkoutInput.parse(input))
  .handler(async ({ data }) => {
    const phone = normalizeKenyanPhone(data.phone);
    const [{ supabaseAdmin }, { createDarajaPassword, darajaSandboxHost, getDarajaAccessToken, getDarajaSandboxConfig }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("./mpesa.server"),
    ]);
    const config = getDarajaSandboxConfig();
    const token = await getDarajaAccessToken(config);
    const { timestamp, password } = createDarajaPassword(config);

    const ids = data.items.map((item) => item.id);
    const { data: products, error: productsError } = await supabaseAdmin
      .from("products").select("id,name,price,in_stock,active").in("id", ids);
    if (productsError) throw new Error("We couldn't verify the cart. Please try again.");
    if (!products || products.length !== ids.length || products.some((product) => !product.active || !product.in_stock || product.price == null || Number(product.price) <= 0)) {
      throw new Error("One or more products are unavailable or need a confirmed price. Please refresh your cart.");
    }

    const byId = new Map(products.map((product) => [product.id, product]));
    const snapshot = data.items.map((item) => {
      const product = byId.get(item.id);
      if (!product) throw new Error("A cart item could not be verified.");
      return { product_id: product.id, name: product.name, unit_price_kes: Number(product.price), quantity: item.qty };
    });
    const amount = snapshot.reduce((sum, item) => sum + Math.round(item.unit_price_kes * 100) / 100 * item.quantity, 0);
    if (!Number.isSafeInteger(amount) || amount < 1 || amount > 250000) {
      throw new Error("The order total is outside the supported M-PESA payment range.");
    }
    const amountKes = Math.round(amount);

    const { data: order, error: orderError } = await supabaseAdmin.from("orders").insert({
      customer_name: data.customerName,
      customer_email: data.customerEmail || null,
      customer_phone: phone,
      items: snapshot,
      amount_kes: amountKes,
      status: "pending_payment",
    }).select("id").single();
    if (orderError || !order) throw new Error("We couldn't create your order. Please try again.");

    const { data: payment, error: paymentError } = await supabaseAdmin.from("mpesa_payments").insert({
      order_id: order.id, phone_number: phone, amount_kes: amountKes, status: "initiated",
    }).select("id").single();
    if (paymentError || !payment) {
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      throw new Error("We couldn't prepare the payment. Please try again.");
    }

    let requestAccepted = false;
    try {
      const response = await fetch(`${darajaSandboxHost}/mpesa/stkpush/v1/processrequest`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          BusinessShortCode: config.shortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: "CustomerPayBillOnline",
          Amount: amountKes,
          PartyA: phone,
          PartyB: config.shortcode,
          PhoneNumber: phone,
          CallBackURL: config.callbackUrl,
          AccountReference: `NTH-${order.id.slice(0, 8)}`,
          TransactionDesc: "Ngara Tech Hub shop order",
        }),
        redirect: "manual",
      });
      const result = await response.json() as {
        MerchantRequestID?: string;
        CheckoutRequestID?: string;
        ResponseCode?: string;
        ResponseDescription?: string;
        errorMessage?: string;
      };
      if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) {
        console.error("Daraja sandbox rejected the STK request", result.errorMessage || result.ResponseDescription || "Unknown provider response");
        throw new Error("Safaricom could not start the payment request.");
      }
      requestAccepted = true;
      const { error: trackingError } = await supabaseAdmin.from("mpesa_payments").update({
        merchant_request_id: result.MerchantRequestID ?? null,
        checkout_request_id: result.CheckoutRequestID,
        status: "pending",
        updated_at: new Date().toISOString(),
      }).eq("id", payment.id);
      if (trackingError) throw new Error("The accepted payment request could not be tracked.");
      return { orderId: order.id, checkoutRequestId: result.CheckoutRequestID, amountKes };
    } catch (error) {
      console.error("M-PESA sandbox checkout failed", error instanceof Error ? error.message : "Unknown error");
      if (!requestAccepted) {
        await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
        await supabaseAdmin.from("mpesa_payments").update({
          status: "failed",
          result_description: "The STK request was not accepted.",
          updated_at: new Date().toISOString(),
        }).eq("id", payment.id);
        throw new Error("We couldn't start the M-PESA payment. Please try again or use the Till details.");
      }
      throw new Error("The M-PESA request was sent, but status tracking is unavailable. Do not pay again; contact us on WhatsApp for help.");
    }
  });

export const getMpesaOrderStatus = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
    checkoutRequestId: z.string().min(1).max(150),
  }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("mpesa_payments")
      .select("order_id")
      .eq("order_id", data.orderId)
      .eq("checkout_request_id", data.checkoutRequestId)
      .maybeSingle();
    if (paymentError || !payment) throw new Error("Payment request not found.");

    const { data: order, error } = await supabaseAdmin
      .from("orders").select("status,amount_kes").eq("id", data.orderId).maybeSingle();
    if (error || !order) throw new Error("Order not found.");
    return { status: order.status, amountKes: order.amount_kes };
  });
