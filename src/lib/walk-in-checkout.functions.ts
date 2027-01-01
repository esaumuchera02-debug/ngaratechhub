import { createServerFn } from "@tanstack/react-start";
import { forwardSupabaseAuth } from "@/lib/supabase-auth-client-middleware";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { normalizeKenyanPhone } from "@/lib/mpesa";
import { z } from "zod";
import { createShopTrackingUrl } from "@/lib/order-tracking";
import { createHash } from "node:crypto";

const walkInInput = z.object({
  customerName: z.string().trim().max(100).optional(),
  issueInvoice: z.boolean().optional().default(false),
  companyName: z.string().trim().max(160).optional(),
  kraPin: z.string().trim().max(20).optional(),
  contactPerson: z.string().trim().max(100).optional(),
  billingEmail: z.string().trim().email().max(254).optional().or(z.literal("")),
  billingAddress: z.string().trim().max(300).optional(),
  phone: z.string().trim().max(16).optional(),
  mode: z.enum(["products", "custom"]),
  paymentMethod: z.enum(["mpesa", "cash", "direct_till", "split"]),
  mpesaAmountKes: z.number().int().min(1).max(250000).optional(),
  tillReference: z.string().trim().max(40).optional(),
  discountKes: z.number().int().min(0).max(250000).default(0),
  items: z.array(z.object({ id: z.string().uuid(), quantity: z.number().int().min(1).max(50) })).max(30).default([]),
  customItems: z.array(z.object({
    description: z.string().trim().min(1).max(160),
    quantity: z.number().int().min(1).max(10000),
    unitPriceKes: z.number().int().min(1).max(250000),
  })).min(1).max(30).optional(),
}).superRefine((value, ctx) => {
  if (!value.issueInvoice && (value.paymentMethod === "mpesa" || value.paymentMethod === "split") && (!value.phone || value.phone.length < 10)) {
    ctx.addIssue({ code: "custom", message: "Enter the customer's M-PESA phone number." });
  }
  if (!value.issueInvoice && value.paymentMethod === "direct_till" && (!value.tillReference || value.tillReference.length < 4)) {
    ctx.addIssue({ code: "custom", message: "Enter the M-PESA transaction code after confirming the Till payment." });
  }
  if (!value.issueInvoice && value.paymentMethod === "split" && (!value.mpesaAmountKes || value.mpesaAmountKes < 1)) {
    ctx.addIssue({ code: "custom", message: "Enter the M-PESA portion of the split payment." });
  }
  if (value.mode === "products" && value.items.length === 0) {
    ctx.addIssue({ code: "custom", message: "Add at least one in-stock product." });
  }
  if (value.mode === "custom" && (!value.customItems?.length || value.customItems.some((item) => !item.description.trim()))) {
    ctx.addIssue({ code: "custom", message: "Add at least one custom item with a description, quantity and unit price." });
  }
});

async function assertAdmin(context: { supabase: any; userId: string }) {
  const { data, error } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (error || !data) throw new Error("Only administrators can manage walk-in sales.");
}

export const createWalkInSale = createServerFn({ method: "POST" })
  .middleware([forwardSupabaseAuth, requireSupabaseAuth])
  .inputValidator((input: unknown) => walkInInput.parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const [{ supabaseAdmin }, { sendWalkInPaymentReceipt }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("@/lib/payment-confirmation.server"),
    ]);
    const phone = data.issueInvoice ? (data.phone ? normalizeKenyanPhone(data.phone) : "") : (data.paymentMethod === "mpesa" || data.paymentMethod === "split") ? normalizeKenyanPhone(data.phone!) : (data.phone ? normalizeKenyanPhone(data.phone) : "");
    let snapshot: Array<{ product_id?: string; name: string; unit_price_kes: number; quantity: number; sale_type?: string }>;
    let subtotalKes: number;
    if (data.mode === "products") {
      const ids = [...new Set(data.items.map((item) => item.id))];
      if (ids.length !== data.items.length) throw new Error("Each product should appear only once in the sale.");
      const { data: products, error } = await supabaseAdmin.from("products").select("id,name,price,in_stock,active").in("id", ids);
      if (error || !products || products.length !== ids.length) throw new Error("Could not verify the selected products.");
      const byId = new Map(products.map((product) => [product.id, product]));
      snapshot = data.items.map((item) => {
        const product = byId.get(item.id);
        if (!product || !product.active || !product.in_stock || product.price == null || Number(product.price) <= 0) {
          throw new Error("One or more selected products are unavailable or have no valid price.");
        }
        return { product_id: product.id, name: product.name, unit_price_kes: Number(product.price), quantity: item.quantity, sale_type: "walk_in_inventory" };
      });
      subtotalKes = Math.round(snapshot.reduce((sum, item) => sum + item.unit_price_kes * item.quantity, 0));
    } else {
      snapshot = (data.customItems ?? []).map((item) => ({
        name: item.description,
        unit_price_kes: item.unitPriceKes,
        quantity: item.quantity,
        sale_type: "walk_in_custom",
      }));
      subtotalKes = Math.round(snapshot.reduce((sum, item) => sum + item.unit_price_kes * item.quantity, 0));
    }
    if (!Number.isSafeInteger(subtotalKes) || subtotalKes < 1 || subtotalKes > 250000) throw new Error("The subtotal must be between KES 1 and KES 250,000.");
    if (data.discountKes >= subtotalKes && data.discountKes !== 0) throw new Error("Discount must be less than the sale subtotal.");
    const amountKes = subtotalKes - data.discountKes;
    const mpesaAmountKes = !data.issueInvoice && data.paymentMethod === "split" ? Number(data.mpesaAmountKes) : amountKes;
    const cashAmountKes = !data.issueInvoice && data.paymentMethod === "split" ? amountKes - mpesaAmountKes : 0;
    if (!data.issueInvoice && data.paymentMethod === "split" && (!Number.isSafeInteger(mpesaAmountKes) || mpesaAmountKes < 1 || cashAmountKes < 1)) {
      throw new Error("Split payment requires at least KES 1 by M-PESA and KES 1 by cash.");
    }
    if (amountKes < 1) throw new Error("The amount to collect must be at least KES 1.");

    if (!data.issueInvoice && (data.paymentMethod === "mpesa" || data.paymentMethod === "split")) {
      const recentSince = new Date(Date.now() - 5 * 60 * 1000).toISOString();
      const { data: activeOrders, error } = await supabaseAdmin.from("orders").select("id")
        .eq("customer_phone", phone).eq("status", "pending_payment").gte("created_at", recentSince).limit(1);
      if (error) throw new Error("Could not check for an existing payment request.");
      if (activeOrders?.length) throw new Error("This customer already has a recent M-PESA prompt pending. Check the counter or Orders before sending another.");
      const secret = process.env["SUPABASE_SERVICE_ROLE_KEY"];
      if (!secret) throw new Error("Payment protection is not configured.");
      const rateKey = createHash("sha256").update(secret).update(":walkin:").update(context.userId).update(":").update(phone).digest("hex");
      const { data: allowed, error: rateError } = await supabaseAdmin.rpc("consume_public_rate_limit", {
        p_scope: "walkin_mpesa_admin", p_key_hash: rateKey, p_limit: 3, p_window_seconds: 900,
      });
      if (rateError || allowed !== true) throw new Error("Too many walk-in payment prompts. Please wait before trying again.");
    }

    const paidImmediately = !data.issueInvoice && (data.paymentMethod === "cash" || data.paymentMethod === "direct_till");
    const { data: order, error: orderError } = await supabaseAdmin.from("orders").insert({
      customer_name: data.customerName?.trim() || "Walk-in Customer",
      customer_email: data.billingEmail?.trim().toLowerCase() || null, customer_phone: phone || null, items: snapshot, amount_kes: amountKes,
      status: "pending_payment",
      paid_at: null,
      payment_method: paidImmediately || data.issueInvoice ? null : data.paymentMethod,
      payment_reference: null,
      company_name: data.companyName?.trim() || null,
      kra_pin: data.kraPin?.trim().toUpperCase() || null,
      billing_contact_person: data.contactPerson?.trim() || null,
      billing_email: data.billingEmail?.trim() || null,
      billing_address: data.billingAddress?.trim() || null,
      fulfilment_method: "pickup", delivery_address: null, delivery_distance_km: null,
      delivery_fee_kes: 0, discount_kes: data.discountKes,
    }).select("id,created_at").single();
    if (orderError || !order) {
      console.error("[ADMIN] Walk-in order insert failed", {
        code: orderError?.code ?? null,
        message: orderError?.message ?? "No order row returned",
        details: orderError?.details ?? null,
        hint: orderError?.hint ?? null,
      });
      throw new Error(`Could not create the walk-in sale: ${orderError?.message ?? "No order row returned"}`);
    }

    if (data.issueInvoice) {
      return { orderId: order.id, amountKes, subtotalKes, discountKes: data.discountKes, paymentMethod: "invoice" as const, status: "pending" as const, issuedInvoice: true };
    }

    if (paidImmediately) {
      const { data: recorded, error: recordError } = await supabaseAdmin.rpc("record_walk_in_manual_payment", {
        p_order_id: order.id,
        p_payment_method: data.paymentMethod,
        p_payment_reference: data.paymentMethod === "direct_till" ? data.tillReference!.trim().toUpperCase() : null,
      });
      if (recordError || recorded !== true) {
        console.error("[COUNTER] Manual payment confirmation failed", { orderId: order.id, message: recordError?.message ?? "Confirmation was not applied" });
        throw new Error("The sale was created, but payment could not be confirmed. Refresh the counter before taking another payment.");
      }
      let receiptEmailSent = false;
      try {
        const receipt = await sendWalkInPaymentReceipt(supabaseAdmin, order.id);
        receiptEmailSent = receipt.sent;
      } catch (receiptError) {
        console.error("[EMAIL] Walk-in payment receipt failed", { orderId: order.id, message: receiptError instanceof Error ? receiptError.message : "Unknown error" });
      }
      return { orderId: order.id, amountKes, subtotalKes, discountKes: data.discountKes, paymentMethod: data.paymentMethod, status: "paid" as const, receiptEmailSent };
    }

    const { data: payment, error: paymentError } = await supabaseAdmin.from("mpesa_payments").insert({
      order_id: order.id, phone_number: phone, amount_kes: mpesaAmountKes, status: "initiated",
    }).select("id").single();
    if (paymentError || !payment) {
      await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
      throw new Error("Could not prepare the M-PESA payment. Please try again.");
    }
    if (data.paymentMethod === "split") {
      const { error: allocationError } = await (supabaseAdmin as any).from("walk_in_payment_allocations").insert([
        { order_id: order.id, payment_method: "cash", amount_kes: cashAmountKes, status: "paid" },
        { order_id: order.id, payment_method: "mpesa", amount_kes: mpesaAmountKes, status: "pending", mpesa_payment_id: payment.id },
      ]);
      if (allocationError) {
        await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
        await supabaseAdmin.from("mpesa_payments").update({ status: "failed", result_description: "Split payment allocation could not be saved." }).eq("id", payment.id);
        throw new Error("Could not prepare the split payment. Please try again.");
      }
    }
    let requestAccepted = false;
    try {
      const { createDarajaPassword, getDarajaAccessToken, getDarajaConfig, postDarajaJson } = await import("@/lib/mpesa.server");
      const config = getDarajaConfig();
      const token = await getDarajaAccessToken(config);
      const { timestamp, password } = createDarajaPassword(config);
      const { response, result } = await postDarajaJson<{
        MerchantRequestID?: string; CheckoutRequestID?: string; ResponseCode?: string;
        ResponseDescription?: string; errorCode?: string; errorMessage?: string;
      }>(config, token, "/mpesa/stkpush/v1/processrequest", {
        BusinessShortCode: config.shortcode, Password: password, Timestamp: timestamp,
        TransactionType: config.transactionType, Amount: mpesaAmountKes, // Split sales request only the M-PESA allocation.
        PartyA: phone,
        PartyB: config.partyB, PhoneNumber: phone, CallBackURL: config.callbackUrl,
        AccountReference: `NTH-WI-${order.id.slice(0, 8)}`, TransactionDesc: "Ngara Tech Hub walk-in sale",
      }, "Walk-in M-PESA STK Push");
      if (!response.ok || result.ResponseCode !== "0" || !result.CheckoutRequestID) throw new Error("Daraja did not accept the payment prompt.");
      requestAccepted = true;
      const { error: trackingError } = await supabaseAdmin.from("mpesa_payments").update({
        merchant_request_id: result.MerchantRequestID ?? null, checkout_request_id: result.CheckoutRequestID,
        status: "pending", updated_at: new Date().toISOString(),
      }).eq("id", payment.id);
      if (trackingError) throw new Error("The prompt was sent but payment tracking could not be saved.");
      return { orderId: order.id, amountKes, subtotalKes, discountKes: data.discountKes, paymentMethod: data.paymentMethod, status: "pending" as const, mpesaAmountKes, cashAmountKes };
    } catch (error) {
      if (!requestAccepted) {
        await supabaseAdmin.from("orders").update({ status: "payment_failed" }).eq("id", order.id);
        await supabaseAdmin.from("mpesa_payments").update({ status: "failed", result_description: "The walk-in STK request was not accepted.", updated_at: new Date().toISOString() }).eq("id", payment.id);
        console.error("[ADMIN] Walk-in STK request failed", { message: error instanceof Error ? error.message : "Unknown error" });
        throw new Error("We couldn't send the M-PESA prompt. Check the number and try again.");
      }
      throw new Error("The M-PESA prompt was sent, but tracking is delayed. Do not send another prompt; refresh the counter and check payment status.");
    }
  });

export const getWalkInCounterStatus = createServerFn({ method: "GET" })
  .middleware([forwardSupabaseAuth, requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ orderId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("orders")
      .select("id,customer_name,customer_email,customer_phone,items,amount_kes,discount_kes,status,created_at,paid_at,payment_method,payment_reference,company_name,kra_pin,billing_contact_person,billing_email,billing_address")
      .eq("id", data.orderId).maybeSingle();
    if (error || !order) throw new Error("Walk-in sale not found.");
    const { data: payments } = await supabaseAdmin.from("mpesa_payments")
      .select("id,status,mpesa_receipt_number,transaction_date,amount_kes,checkout_request_id,result_code,result_description")
      .eq("order_id", order.id).order("created_at", { ascending: false }).limit(1);
    let payment = payments?.[0] ?? null;
    let orderForResponse = order;

    // A callback may have saved the verified payment row but failed before the order
    // transition. Re-run the shared idempotent handler on the next counter refresh.
    if (order.status === "pending_payment" && payment?.status === "success") {
      try {
        const { confirmVerifiedMpesaPayment, sendConfirmedPaymentReceipt } = await import("@/lib/payment-confirmation.server");
        const { data: confirmed, error: confirmationError } = await confirmVerifiedMpesaPayment(supabaseAdmin, {
          p_order_id: order.id,
          p_payment_id: payment.id,
          p_receipt: payment.mpesa_receipt_number,
          p_transaction_date: payment.transaction_date,
          p_result_code: 0,
          p_result_description: "Previously verified counter payment reconciled during status check",
        });
        if (confirmationError || confirmed !== true) throw new Error("Could not reconcile the verified counter payment.");
        await sendConfirmedPaymentReceipt(supabaseAdmin, payment);
        const refreshed = await supabaseAdmin.from("orders")
          .select("id,customer_name,customer_email,customer_phone,items,amount_kes,discount_kes,status,created_at,paid_at,payment_method,payment_reference,company_name,kra_pin,billing_contact_person,billing_email,billing_address")
          .eq("id", order.id).maybeSingle();
        if (refreshed.error || !refreshed.data) throw new Error("Could not reload the reconciled counter sale.");
        orderForResponse = refreshed.data;
      } catch (reconcileError) {
        console.warn("[ADMIN] Could not reconcile verified counter payment", reconcileError instanceof Error ? reconcileError.message : "Unknown error");
      }
    }

    // Counter STK sales use the same provider-verified recovery path as online checkout.
    // This repairs a missed callback without asking staff to mark an unverified payment paid.
    if (order.status === "pending_payment" && payment && ["initiated", "pending"].includes(payment.status) && payment.checkout_request_id) {
      try {
        const [{ queryDarajaStkPayment }, { confirmVerifiedMpesaPayment, sendConfirmedPaymentReceipt }] = await Promise.all([
          import("@/lib/mpesa.server"),
          import("@/lib/payment-confirmation.server"),
        ]);
        const result = await queryDarajaStkPayment(payment.checkout_request_id);
        // Daraja uses this HTTP error while the customer is still entering their PIN.
        // It is explicitly non-terminal: keep the payment/order pending and let the counter poll.
        const resultCode = Number(result.ResultCode);
        const matchesRequest = result.CheckoutRequestID === payment.checkout_request_id;
        if (result.pending === true) {
          // Daraja's 500.001.1001 means the subscriber transaction is still in progress.
          // Never turn this into a failed order based on elapsed time: the customer may
          // still be entering their PIN, and a later callback/query can confirm payment.
          // Keep the order and payment pending so the counter continues polling safely.
        } else if (result.ResponseCode === "0" && matchesRequest && Number.isFinite(resultCode) && resultCode === 0) {
          const { data: confirmed, error: confirmationError } = await confirmVerifiedMpesaPayment(supabaseAdmin, {
            p_order_id: order.id,
            p_payment_id: payment.id,
            p_receipt: payment.mpesa_receipt_number,
            p_transaction_date: payment.transaction_date,
            p_result_code: 0,
            p_result_description: result.ResultDesc ?? "Safaricom STK Query confirmed payment",
          });
          if (confirmationError || confirmed !== true) throw new Error("Could not reconcile the confirmed counter payment.");
          await sendConfirmedPaymentReceipt(supabaseAdmin, payment);
          const refreshed = await supabaseAdmin.from("orders")
            .select("id,customer_name,customer_email,customer_phone,items,amount_kes,discount_kes,status,created_at,paid_at,payment_method,payment_reference,company_name,kra_pin,billing_contact_person,billing_email,billing_address")
            .eq("id", order.id).maybeSingle();
          if (refreshed.error || !refreshed.data) throw new Error("Could not reload the confirmed counter sale.");
          orderForResponse = refreshed.data;
          const refreshedPayments = await supabaseAdmin.from("mpesa_payments")
            .select("id,status,mpesa_receipt_number,transaction_date,amount_kes,checkout_request_id,result_code,result_description")
            .eq("order_id", order.id).order("created_at", { ascending: false }).limit(1);
          payment = refreshedPayments.data?.[0] ?? payment;
        } else if (
          result.ResponseCode === "0" && matchesRequest && Number.isFinite(resultCode) &&
          [1032, 1037, 2001].includes(resultCode)
        ) {
          // Only documented terminal outcomes fail immediately. Unknown non-zero results
          // can be transient/inconclusive, so leave the order pending for another status check.
          const failureReason = resultCode === 1032
            ? "Cancelled by customer. The M-PESA request was cancelled on the phone."
            : "The M-PESA prompt timed out or the SIM was busy. Ask the customer to unlock their SIM and phone, then retry or pay via Till 3393370.";
          const { data: failedPayment, error: failureUpdateError } = await supabaseAdmin.from("mpesa_payments")
            .update({ status: "failed", result_code: resultCode, result_description: failureReason, updated_at: new Date().toISOString() })
            .eq("id", payment.id).in("status", ["initiated", "pending"])
            .select("id").maybeSingle();
          if (failureUpdateError) throw new Error("Could not save the Safaricom payment failure.");
          if (failedPayment) {
            await supabaseAdmin.from("orders").update({ status: "payment_failed" })
              .eq("id", order.id).eq("status", "pending_payment");
          }
          const refreshed = await supabaseAdmin.from("orders")
            .select("id,customer_name,customer_email,customer_phone,items,amount_kes,discount_kes,status,created_at,paid_at,payment_method,payment_reference,company_name,kra_pin,billing_contact_person,billing_email,billing_address")
            .eq("id", order.id).maybeSingle();
          if (refreshed.error || !refreshed.data) throw new Error("Could not reload the failed counter sale.");
          orderForResponse = refreshed.data;
          const refreshedPayments = await supabaseAdmin.from("mpesa_payments")
            .select("id,status,mpesa_receipt_number,transaction_date,amount_kes,checkout_request_id,result_code,result_description")
            .eq("order_id", order.id).order("created_at", { ascending: false }).limit(1);
          payment = refreshedPayments.data?.[0] ?? payment;
        }
      } catch (error) {
        console.warn("[ADMIN] Walk-in STK status query did not confirm payment", error instanceof Error ? error.message : "Unknown error");
      }
    }
    const paid = orderForResponse.status === "paid" || ["processing", "ready_for_collection", "ready_for_dispatch", "shipped", "delivered", "completed"].includes(orderForResponse.status);
    const { createDocumentUrl } = await import("@/lib/documents/order-pdf.server");
    const receiptClaims = { type: "receipt" as const, orderId: orderForResponse.id, ...(payment?.status === "success" ? { paymentId: payment.id } : {}) };
    const invoicePdfUrl = createDocumentUrl({ type: "invoice", orderId: orderForResponse.id });
    const receiptPdfUrl = paid ? createDocumentUrl({ ...receiptClaims, paper: "a4" }) : null;
    const receiptThermalPdfUrl = paid ? createDocumentUrl({ ...receiptClaims, paper: "thermal" }) : null;
    return { ...orderForResponse, payment, paid, invoicePdfUrl, receiptPdfUrl, receiptThermalPdfUrl };
  });


export const recordWalkInInvoicePayment = createServerFn({ method: "POST" })
  .middleware([forwardSupabaseAuth, requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
    paymentMethod: z.enum(["cash", "direct_till"]),
    tillReference: z.string().trim().max(40).optional(),
  }).superRefine((value, ctx) => {
    if (value.paymentMethod === "direct_till" && (!value.tillReference || value.tillReference.length < 4)) {
      ctx.addIssue({ code: "custom", message: "Enter the M-PESA Till transaction code." });
    }
  }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const [{ supabaseAdmin }, { sendWalkInPaymentReceipt }] = await Promise.all([
      import("@/integrations/supabase/client.server"),
      import("@/lib/payment-confirmation.server"),
    ]);
    const { data: order, error: loadError } = await supabaseAdmin.from("orders")
      .select("id,status,payment_method,items")
      .eq("id", data.orderId).maybeSingle();
    if (loadError || !order) throw new Error("Invoice order not found.");
    if (order.status !== "pending_payment" || order.payment_method !== null) {
      throw new Error("This invoice is no longer awaiting manual payment. Refresh the counter.");
    }
    const isWalkIn = Array.isArray(order.items) && order.items.some((item: any) => String(item?.sale_type ?? "").startsWith("walk_in"));
    if (!isWalkIn) throw new Error("Only walk-in invoice orders can be marked paid here.");
    const { data: recorded, error } = await supabaseAdmin.rpc("record_walk_in_manual_payment", {
      p_order_id: data.orderId,
      p_payment_method: data.paymentMethod,
      p_payment_reference: data.paymentMethod === "direct_till" ? data.tillReference!.trim().toUpperCase() : null,
    });
    if (error || recorded !== true) throw new Error("Could not record invoice payment. Refresh and check the order status.");
    let receiptEmailSent = false;
    try {
      const receipt = await sendWalkInPaymentReceipt(supabaseAdmin, data.orderId);
      receiptEmailSent = receipt.sent;
    } catch (receiptError) {
      console.error("[EMAIL] Walk-in invoice payment receipt failed", { orderId: data.orderId, message: receiptError instanceof Error ? receiptError.message : "Unknown error" });
    }
    return { updated: true, receiptEmailSent };
  });


export const emailWalkInReceipt = createServerFn({ method: "POST" })
  .middleware([forwardSupabaseAuth, requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    orderId: z.string().uuid(),
  }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin.from("orders")
      .select("id,customer_name,customer_phone,customer_email,items,amount_kes,discount_kes,status,payment_method,payment_reference,paid_at,fulfilment_method,delivery_address")
      .eq("id", data.orderId).maybeSingle();
    if (error || !order) throw new Error("Walk-in sale not found.");
    if (!Array.isArray(order.items) || !order.items.some((item: any) => String(item?.sale_type ?? "").startsWith("walk_in"))) {
      throw new Error("This email action is only available for walk-in counter sales.");
    }
    if (!["paid", "processing", "ready_for_collection", "completed"].includes(order.status)) {
      throw new Error("A receipt can only be emailed after payment is confirmed.");
    }
    const savedEmail = order.customer_email?.trim().toLowerCase();
    if (!savedEmail || !z.string().email().safeParse(savedEmail).success) {
      throw new Error("No customer email was saved on this sale. Use the printed receipt instead.");
    }
    const { data: payments } = await supabaseAdmin.from("mpesa_payments")
      .select("id,status,mpesa_receipt_number,transaction_date")
      .eq("order_id", order.id).order("created_at", { ascending: false }).limit(1);
    const payment = payments?.[0] ?? null;
    const receiptNumber = payment?.mpesa_receipt_number || order.payment_reference || (order.payment_method === "cash" ? "CASH" : "COUNTER");
    const { createDocumentUrl } = await import("@/lib/documents/order-pdf.server");
    const receiptPdfUrl = createDocumentUrl({ type: "receipt", orderId: order.id, ...(payment?.status === "success" ? { paymentId: payment.id } : {}), paper: "a4" });
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const result = await sendTemplateEmail("payment_receipt", savedEmail, {
      templateData: {
        name: order.customer_name || "Walk-in Customer",
        orderId: order.id,
        amountKes: Number(order.amount_kes),
        receiptNumber,
        paymentMethod: order.payment_method || 'cash',
        transactionDate: payment?.transaction_date || order.paid_at,
        phone: order.customer_phone,
        email: savedEmail,
        items: order.items,
        fulfilmentMethod: "pickup",
        discountKes: Number(order.discount_kes || 0),
        receiptPdfUrl,
        trackingUrl: createShopTrackingUrl(order.id),
      },
      idempotencyKey: `walkin-receipt-email:${order.id}:${savedEmail}`,
    });
    if (!result.sent) throw new Error("The receipt email could not be sent. Please try again.");
    return { sent: true, email: savedEmail };
  });
