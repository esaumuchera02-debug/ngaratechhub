import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { createHash } from "node:crypto";
import { z } from "zod";
import { normalizeKenyanPhone } from "./mpesa";

const itemSchema = z.array(z.object({ id: z.string().uuid(), qty: z.number().int().min(1).max(50), phoneModel: z.string().trim().max(100).optional().default(""), colour: z.string().trim().max(60).optional().default("") })).min(1).max(30);
const fulfilmentSchema = z.enum(["pickup", "delivery"]);
const deliveryInput = z.object({ address: z.string().trim().min(5).max(300) });
const checkoutInput = z.object({
  customerName: z.string().trim().min(1).max(100),
  customerEmail: z.string().trim().email().max(255),
  phone: z.string().trim().min(10).max(16),
  items: itemSchema,
  fulfilmentMethod: fulfilmentSchema.default("pickup"),
  deliveryAddress: z.string().trim().max(300).optional().default(""),
});

const DELIVERY_ORIGIN = "Highlands Plaza, Ground Floor, Opposite Qwetu Parklands, Ngara, Nairobi, Kenya";
const MIN_DELIVERY_FEE_KES = 150;
const ONLINE_DISCOUNT_RATE = 0.05;

async function hasPreviousPaidOrder(supabaseAdmin: any, email: string, phone: string) {
  const [byEmail, byPhone] = await Promise.all([
    supabaseAdmin.from("orders").select("id").eq("status", "paid").ilike("customer_email", email).limit(1),
    supabaseAdmin.from("orders").select("id").eq("status", "paid").eq("customer_phone", phone).limit(1),
  ]);
  if (byEmail.error || byPhone.error) {
    console.error("[CHECKOUT] Could not verify first-order discount eligibility", {
      emailQueryError: byEmail.error?.message ?? null,
      phoneQueryError: byPhone.error?.message ?? null,
    });
    throw new Error("We couldn't verify first-order discount eligibility. Please try again.");
  }
  return (byEmail.data?.length ?? 0) > 0 || (byPhone.data?.length ?? 0) > 0;
}


async function enforcePublicRateLimit(scope: string, limit: number, windowSeconds: number) {
  const request = getRequest();
  const forwarded = request?.headers.get("cf-connecting-ip")
    ?? request?.headers.get("x-real-ip")
    ?? request?.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (!forwarded) throw new Error("We couldn't verify this request. Please try again.");
  const pepper = process.env["SUPABASE_SERVICE_ROLE_KEY"];
  if (!pepper) throw new Error("Request protection is not configured.");
  const keyHash = createHash("sha256").update(pepper).update(":").update(forwarded).digest("hex");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any).rpc("consume_public_rate_limit", {
    p_scope: scope,
    p_key_hash: keyHash,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error || data !== true) {
    if (error) console.error("[RATE LIMIT] Could not evaluate public request limit", { scope, code: error.code });
    throw new Error("Too many requests. Please wait a moment and try again.");
  }
}

async function calculateRoadDelivery(address: string) {
  const apiKey = process.env["GOOGLE_MAPS_API_KEY"];
  if (!apiKey) throw new Error("Online delivery pricing is not yet activated. Please contact Ngara Tech Hub on WhatsApp.");
  const response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": apiKey,
      "X-Goog-FieldMask": "routes.distanceMeters",
    },
    body: JSON.stringify({
      origin: { address: DELIVERY_ORIGIN },
      destination: { address },
      travelMode: "DRIVE",
      routingPreference: "TRAFFIC_UNAWARE",
    }),
    redirect: "manual",
  });
  if (!response.ok) {
    const body = await response.text();
    // Log provider diagnostics only; never log the API key or request headers.
    console.error("[DELIVERY] Google Routes API request failed", {
      status: response.status,
      statusText: response.statusText,
      contentType: response.headers.get("content-type"),
      bodyPreview: body.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 500),
    });
    throw new Error("We couldn't calculate the road distance. Please check the location or contact us on WhatsApp.");
  }
  const result = await response.json() as {
    routes?: Array<{ distanceMeters?: number }>;
  };
  const route = result.routes?.[0];
  if (!route || typeof route.distanceMeters !== "number" || !Number.isFinite(route.distanceMeters) || route.distanceMeters <= 0) {
    console.error("[DELIVERY] Google Routes API returned no usable route", {
      routeCount: result.routes?.length ?? 0,
      hasDistance: typeof route?.distanceMeters === "number",
    });
    throw new Error("We couldn't find that delivery location. Enter a more specific estate, building or road in Nairobi.");
  }
  const distanceKm = Math.round((route.distanceMeters / 1000) * 10) / 10;
  const baseFee = Number(process.env["DELIVERY_BASE_FEE_KES"] ?? MIN_DELIVERY_FEE_KES);
  const perKmRate = Number(process.env["DELIVERY_PER_KM_KES"] ?? 30);
  if (!Number.isFinite(baseFee) || !Number.isFinite(perKmRate) || baseFee < MIN_DELIVERY_FEE_KES || perKmRate < 0) {
    throw new Error("Delivery pricing is not configured correctly. Please contact Ngara Tech Hub.");
  }
  const deliveryFeeKes = Math.ceil(baseFee + Math.ceil(distanceKm) * perKmRate);
  if (!Number.isSafeInteger(deliveryFeeKes) || deliveryFeeKes > 20000) {
    throw new Error("That delivery location is outside the current online delivery range. Please contact us on WhatsApp.");
  }
  return { distanceKm, deliveryFeeKes };
}

export const getDeliveryQuote = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => deliveryInput.parse(input))
  .handler(async ({ data }) => {
    await enforcePublicRateLimit("delivery_quote", 10, 60);
    const { distanceKm, deliveryFeeKes } = await calculateRoadDelivery(data.address);
    return { distanceKm, deliveryFeeKes };
  });

export const initiateMpesaCheckout = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => checkoutInput.parse(input))
  .handler(async ({ data }) => {
    const phone = normalizeKenyanPhone(data.phone);
    const [{ supabaseAdmin }, { createDarajaPassword, getDarajaAccessToken, getDarajaConfig, postDarajaJson }, { createDocumentUrl }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("./mpesa.server"),
      import("./documents/order-pdf.server"),
    ]);
    const config = getDarajaConfig();
    let token: string;
    try {
      token = await getDarajaAccessToken(config);
    } catch (error) {
      // Keep provider diagnostics in server logs; customers only see a plain message.
      console.error("[M-PESA] Could not get a Daraja access token", {
        environment: config.environment,
        message: error instanceof Error ? error.message : "Unknown error",
      });
      throw new Error("We couldn't start the M-PESA payment. Please try again or use the Till details.");
    }

    const ids = [...new Set(data.items.map((item) => item.id))];
    const { data: products, error: productsError } = await supabaseAdmin
      .from("products").select("id,name,category,price,in_stock,active,compatible_models,available_colours").in("id", ids);
    if (productsError) throw new Error("We couldn't verify the cart. Please try again.");
    if (!products || products.length !== ids.length || products.some((product) => !product.active || !product.in_stock || product.price == null || Number(product.price) <= 0)) {
      throw new Error("One or more products are unavailable or need a confirmed price. Please refresh your cart.");
    }

    const byId = new Map(products.map((product) => [product.id, product]));
    const snapshot = data.items.map((item) => {
      const product = byId.get(item.id);
      if (!product) throw new Error("A cart item could not be verified.");
      const compatibleModels = Array.isArray(product.compatible_models) ? product.compatible_models : [];
      const availableColours = Array.isArray(product.available_colours) ? product.available_colours : [];
      const requiresModel = /case|cover|screen protector|screen glass|tempered glass|screen guard/i.test(`${product.name} ${product.category}`);
      if ((compatibleModels.length > 0 || requiresModel) && !item.phoneModel) {
        throw new Error(`Select a phone model for ${product.name}.`);
      }
      if (compatibleModels.length > 0 && !compatibleModels.includes(item.phoneModel)) {
        throw new Error(`The selected phone model is not available for ${product.name}. Please refresh the shop and try again.`);
      }
      if (availableColours.length > 0 && !item.colour) {
        throw new Error(`Select a colour for ${product.name}.`);
      }
      if (availableColours.length > 0 && !availableColours.includes(item.colour)) {
        throw new Error(`The selected colour is not available for ${product.name}. Please refresh the shop and try again.`);
      }
      return { product_id: product.id, name: product.name, unit_price_kes: Number(product.price), quantity: item.qty, ...(item.phoneModel ? { phone_model: item.phoneModel } : {}), ...(item.colour ? { colour: item.colour } : {}) };
    });
    const subtotal = snapshot.reduce((sum, item) => sum + Math.round(item.unit_price_kes * 100) / 100 * item.quantity, 0);
    if (!Number.isSafeInteger(Math.round(subtotal)) || subtotal < 1 || subtotal > 250000) {
      throw new Error("The order total is outside the supported M-PESA payment range.");
    }

    let deliveryFeeKes = 0;
    let distanceKm: number | null = null;
    let normalizedAddress: string | null = null;
    if (data.fulfilmentMethod === "delivery") {
      await enforcePublicRateLimit("delivery_checkout", 10, 60);
      normalizedAddress = data.deliveryAddress.trim();
      if (normalizedAddress.length < 5) throw new Error("Enter a complete delivery location.");
      const quote = await calculateRoadDelivery(normalizedAddress);
      deliveryFeeKes = quote.deliveryFeeKes;
      distanceKm = quote.distanceKm;
    }
    // Apply the 5% promotion only to a customer's first successfully paid order.
    // Match by either email or M-PESA phone so changing one contact detail does not repeat it.
    const returningCustomer = await hasPreviousPaidOrder(
      supabaseAdmin,
      data.customerEmail.trim().toLowerCase(),
      phone,
    );
    const discountKes = returningCustomer ? 0 : Math.round(Math.round(subtotal) * ONLINE_DISCOUNT_RATE);
    const amountKes = Math.round(subtotal) - discountKes + deliveryFeeKes;
    if (!Number.isSafeInteger(amountKes) || amountKes < 1 || amountKes > 250000) {
      throw new Error("The order total is outside the supported M-PESA payment range.");
    }

    const { data: order, error: orderError } = await supabaseAdmin.from("orders").insert({
      customer_name: data.customerName,
      customer_email: data.customerEmail || null,
      customer_phone: phone,
      items: snapshot,
      amount_kes: amountKes,
      discount_kes: discountKes,
      status: "pending_payment",
      fulfilment_method: data.fulfilmentMethod,
      delivery_address: normalizedAddress,
      delivery_distance_km: distanceKm,
      delivery_fee_kes: deliveryFeeKes,
    }).select("id").single();
    if (orderError || !order) {
      // Keep database diagnostics in server logs; never expose schema details to customers.
      console.error("[M-PESA] Order insert failed", {
        code: orderError?.code ?? null,
        message: orderError?.message ?? "No order row returned",
        details: orderError?.details ?? null,
        hint: orderError?.hint ?? null,
      });
      throw new Error("We couldn't create your order. Please try again.");
    }

    const { data: payment, error: paymentError } = await supabaseAdmin.from("mpesa_payments").insert({
      order_id: order.id, phone_number: phone, amount_kes: amountKes, status: "initiated",
    }).select("id").single();
    if (paymentError || !payment) {
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      throw new Error("We couldn't prepare the payment. Please try again.");
    }

    let requestAccepted = false;
    const { timestamp, password } = createDarajaPassword(config);
    try {
      const { response, result } = await postDarajaJson<{
        MerchantRequestID?: string;
        CheckoutRequestID?: string;
        ResponseCode?: string;
        ResponseDescription?: string;
        errorCode?: string;
        errorMessage?: string;
      }>(
        config,
        token,
        "/mpesa/stkpush/v1/processrequest",
        {
          BusinessShortCode: config.shortcode,
          Password: password,
          Timestamp: timestamp,
          TransactionType: config.transactionType,
          Amount: amountKes,
          PartyA: phone,
          PartyB: config.partyB,
          PhoneNumber: phone,
          CallBackURL: config.callbackUrl,
          AccountReference: `NTH-${order.id.slice(0, 8)}`,
          TransactionDesc: "Ngara Tech Hub shop order",
        },
        "M-PESA STK Push",
      );
      if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) {
        console.error("[M-PESA] STK request rejected by Daraja", {
          environment: config.environment,
          errorCode: result.errorCode ?? null,
          errorMessage: result.errorMessage ?? result.ResponseDescription ?? null,
        });
        throw new Error(`DARAJA_PROVIDER:${result.errorCode ?? "unknown"}:${result.errorMessage ?? result.ResponseDescription ?? "Unknown provider response"}`);
      }
      requestAccepted = true;
      const { error: trackingError } = await supabaseAdmin.from("mpesa_payments").update({
        merchant_request_id: result.MerchantRequestID ?? null,
        checkout_request_id: result.CheckoutRequestID,
        status: "pending",
        updated_at: new Date().toISOString(),
      }).eq("id", payment.id);
      if (trackingError) throw new Error("The accepted payment request could not be tracked.");
      try {
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        await sendTemplateEmail("order_confirmation", data.customerEmail, {
          templateData: {
            name: data.customerName,
            orderId: order.id,
            amountKes,
            items: snapshot,
            fulfilmentMethod: data.fulfilmentMethod,
            deliveryAddress: normalizedAddress,
            phone,
            email: data.customerEmail,
            invoicePdfUrl: createDocumentUrl({ type: "invoice", orderId: order.id }),
            discountKes,
            deliveryFeeKes,
          },
          idempotencyKey: `order-confirmation:${order.id}`,
        });
      } catch (emailError) {
        console.error("[EMAIL] Order confirmation failed", {
          orderId: order.id,
          message: emailError instanceof Error ? emailError.message : "Unknown error",
        });
      }
      try {
        const { BUSINESS } = await import("@/lib/business");
        const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
        const adminEmail = process.env["ADMIN_NOTIFICATION_EMAIL"] || BUSINESS.email;
        await sendTemplateEmail("admin_new_order", adminEmail, {
          templateData: {
            customerName: data.customerName,
            customerEmail: data.customerEmail,
            phone,
            orderId: order.id,
            amountKes,
            items: snapshot,
            fulfilmentMethod: data.fulfilmentMethod,
            deliveryAddress: normalizedAddress,
            discountKes,
            deliveryFeeKes,
          },
          idempotencyKey: `admin-order:${order.id}`,
        });
      } catch (emailError) {
        console.error("[EMAIL] Admin order notification failed", {
          orderId: order.id,
          message: emailError instanceof Error ? emailError.message : "Unknown error",
        });
      }
      return { orderId: order.id, checkoutRequestId: result.CheckoutRequestID, amountKes, deliveryFeeKes, discountKes, distanceKm };
    } catch (error) {
      const providerMessage = error instanceof Error ? error.message : "Unknown error";
      console.error("[M-PESA] STK checkout failed", {
        environment: config.environment,
        providerError: providerMessage.startsWith("DARAJA_PROVIDER:") ? providerMessage.slice("DARAJA_PROVIDER:".length) : null,
        message: providerMessage.startsWith("DARAJA_PROVIDER:") ? "Daraja rejected the STK request." : providerMessage,
      });
      if (!requestAccepted) {
        await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
        await supabaseAdmin.from("mpesa_payments").update({
          status: "failed",
          result_description: "The STK request was not accepted.",
          updated_at: new Date().toISOString(),
        }).eq("id", payment.id);
        if (/Unable to lock subscriber|already in process/i.test(providerMessage)) {
          throw new Error("You already have an M-PESA prompt waiting on your phone. Complete or cancel it, wait about a minute, then try again.");
        }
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
    const [{ supabaseAdmin }, { queryDarajaStkPayment }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("./mpesa.server"),
    ]);
    const { data: payment, error: paymentError } = await supabaseAdmin
      .from("mpesa_payments")
      .select("id,order_id,status")
      .eq("order_id", data.orderId)
      .eq("checkout_request_id", data.checkoutRequestId)
      .maybeSingle();
    if (paymentError || !payment) throw new Error("Payment request not found.");

    const { data: order, error } = await supabaseAdmin
      .from("orders").select("status,amount_kes").eq("id", data.orderId).maybeSingle();
    if (error || !order) throw new Error("Order not found.");

    // Only query Safaricom while the matching local payment is still pending.
    // A provider-confirmed success for this exact CheckoutRequestID safely repairs a missed callback.
    if (order.status === "pending_payment" && payment.status === "pending") {
      try {
        const result = await queryDarajaStkPayment(data.checkoutRequestId);
        if (
          result.ResponseCode === "0" &&
          String(result.ResultCode) === "0" &&
          result.CheckoutRequestID === data.checkoutRequestId
        ) {
          const now = new Date().toISOString();
          const { error: paymentUpdateError } = await supabaseAdmin.from("mpesa_payments").update({
            status: "success",
            result_code: 0,
            result_description: result.ResultDesc ?? "Safaricom STK Query confirmed payment",
            updated_at: now,
          }).eq("id", payment.id).eq("checkout_request_id", data.checkoutRequestId).eq("status", "pending");
          if (paymentUpdateError) throw new Error("Could not record the Safaricom-confirmed payment.");
          const { error: orderUpdateError } = await supabaseAdmin.from("orders")
            .update({ status: "paid", paid_at: now }).eq("id", data.orderId).eq("status", "pending_payment");
          if (orderUpdateError) throw new Error("Could not update the confirmed order.");
        }
      } catch (error) {
        // A query timeout or a still-processing response must never be treated as a failed payment.
        console.warn("[M-PESA] STK status query did not confirm payment", error instanceof Error ? error.message : "Unknown error");
      }
    }

    const { data: latestOrder, error: latestOrderError } = await supabaseAdmin
      .from("orders").select("status,amount_kes").eq("id", data.orderId).maybeSingle();
    if (latestOrderError || !latestOrder) throw new Error("Order not found.");
    return { status: latestOrder.status, amountKes: latestOrder.amount_kes };
  });
