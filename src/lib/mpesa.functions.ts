import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const checkoutInput = z.object({
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().trim().email().max(255).optional().or(z.literal("")),
  phone: z.string().trim().min(10).max(16),
  items: z.array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(50) })).min(1).max(30),
});

function normalizeKenyanPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  throw new Error("Enter a valid Kenyan M-PESA number, e.g. 07XXXXXXXX.");
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Payment setup is incomplete: missing ${name}.`);
  return value;
}

async function getAccessToken(key: string, secret: string) {
  const auth = Buffer.from(`${key}:${secret}`).toString("base64");
  const host = process.env.MPESA_ENV === "production"
    ? "https://api.safaricom.co.ke"
    : "https://sandbox.safaricom.co.ke";
  const response = await fetch(`${host}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  const body = await response.json() as { access_token?: string; errorMessage?: string };
  if (!response.ok || !body.access_token) throw new Error(body.errorMessage || "Could not authenticate with M-PESA.");
  return { token: body.access_token, host };
}

export const initiateMpesaCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => checkoutInput.parse(input))
  .handler(async ({ data }) => {
    const phone = normalizeKenyanPhone(data.phone);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const ids = data.items.map((item) => item.id);
    const { data: products, error: productsError } = await supabaseAdmin
      .from("products").select("id,name,price,in_stock,active").in("id", ids);
    if (productsError) throw new Error("We couldn't verify the cart. Please try again.");
    if (!products || products.length !== ids.length || products.some((p) => !p.active || !p.in_stock || p.price == null || Number(p.price) <= 0)) {
      throw new Error("One or more products are unavailable or need a confirmed price. Please refresh your cart.");
    }

    const byId = new Map(products.map((p) => [p.id, p]));
    const snapshot = data.items.map((item) => {
      const product = byId.get(item.id);
      if (!product) throw new Error("A cart item could not be verified.");
      return { product_id: product.id, name: product.name, unit_price_kes: Number(product.price), quantity: item.qty };
    });
    const amount = snapshot.reduce((sum, item) => sum + Math.round(item.unit_price_kes * 100) / 100 * item.quantity, 0);
    if (!Number.isSafeInteger(Math.round(amount)) || amount < 1 || amount > 250000) {
      throw new Error("The order total is outside the supported M-PESA payment range.");
    }
    const amountKes = Math.round(amount);

    const { token, host } = await getAccessToken(requiredEnv("MPESA_CONSUMER_KEY"), requiredEnv("MPESA_CONSUMER_SECRET"));
    const shortcode = requiredEnv("MPESA_SHORTCODE");
    const passkey = requiredEnv("MPESA_PASSKEY");
    const callbackUrl = requiredEnv("MPESA_CALLBACK_URL");
    const timestamp = new Date().toISOString().replace(/[-:TZ.]/g, "").slice(0, 14);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString("base64");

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

    try {
      const response = await fetch(`${host}/mpesa/stkpush/v1/processrequest`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({
          BusinessShortCode: shortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: "CustomerPayBillOnline",
          Amount: amountKes,
          PartyA: phone,
          PartyB: shortcode,
          PhoneNumber: phone,
          CallBackURL: callbackUrl,
          AccountReference: `NTH-${order.id.slice(0, 8)}`,
          TransactionDesc: "Ngara Tech Hub shop order",
        }),
      });
      const result = await response.json() as {
        MerchantRequestID?: string; CheckoutRequestID?: string; ResponseCode?: string; ResponseDescription?: string; errorMessage?: string;
      };
      if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) {
        throw new Error(result.errorMessage || result.ResponseDescription || "Safaricom could not start the payment request.");
      }
      await supabaseAdmin.from("mpesa_payments").update({
        merchant_request_id: result.MerchantRequestID ?? null,
        checkout_request_id: result.CheckoutRequestID,
        status: "pending",
      }).eq("id", payment.id);
      return { orderId: order.id, checkoutRequestId: result.CheckoutRequestID, amountKes };
    } catch (error) {
      await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
      await supabaseAdmin.from("mpesa_payments").update({ status: "failed", result_description: error instanceof Error ? error.message : "STK request failed" }).eq("id", payment.id);
      throw error;
    }
  });

export const getMpesaOrderStatus = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("orders").select("status,amount_kes").eq("id", data.orderId).maybeSingle();
    if (error || !order) throw new Error("Order not found.");
    return { status: order.status, amountKes: order.amount_kes };
  });
